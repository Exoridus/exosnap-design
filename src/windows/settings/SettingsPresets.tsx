import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Button, Dialog, Menu, Select, Switch, TextField } from '../../components';
import { useText } from '../../locales';
import {
  createBuiltinPresetValues,
  createSettingsState,
  type SettingsState,
} from '../../mocks/settings';
import {
  applyPresetValues,
  builtinPresetNames,
  parseFixturePreset,
  serializeFixturePreset,
  validatePresetName,
} from './presetCodec';

export function SettingsPresetNameDialog({
  open,
  name,
  takenNames,
  onNameChange,
  onSave,
  onClose,
  renaming = false,
  disabled = false,
}: {
  open: boolean;
  name: string;
  takenNames: readonly string[];
  onNameChange: (name: string) => void;
  onSave: () => void;
  onClose: () => void;
  renaming?: boolean;
  disabled?: boolean;
}) {
  const text = useText();
  const { error } = validatePresetName(name, takenNames);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (open) form.current?.querySelector('input')?.focus();
  }, [open]);
  return (
    <Dialog
      open={open}
      title={
        renaming
          ? text('Preset umbenennen', 'Rename preset')
          : text('Preset speichern', 'Save preset')
      }
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>{text('Abbrechen', 'Cancel')}</Button>
          <Button tone="primary" disabled={disabled || !!error} onClick={onSave}>
            {text('Speichern', 'Save')}
          </Button>
        </>
      }
    >
      <form
        ref={form}
        onSubmit={(event) => {
          event.preventDefault();
          if (!disabled && !error) onSave();
        }}
      >
        <TextField
          label={text('Preset-Name', 'Preset name')}
          value={name}
          disabled={disabled}
          onChange={onNameChange}
          error={
            error === 'duplicate'
              ? text('Dieser Name ist bereits vergeben.', 'This name is already in use.')
              : error === 'length'
                ? text('Verwende höchstens 80 Zeichen.', 'Use no more than 80 characters.')
                : error === 'reserved'
                  ? text('Dieser Name ist nicht zulässig.', 'This name cannot be used.')
                  : undefined
          }
        />
        <p className="exo-muted">
          {text(
            'Gib einen noch nicht verwendeten Namen ein.',
            'Enter a name that is not already in use.',
          )}
        </p>
      </form>
    </Dialog>
  );
}

export function SettingsPresetControls({
  state,
  onStateChange,
  onNotice,
  controlsLocked = false,
}: {
  state: SettingsState;
  onStateChange: Dispatch<SetStateAction<SettingsState>>;
  onNotice: (message: string) => void;
  controlsLocked?: boolean;
}) {
  const text = useText();
  const [dialog, setDialog] = useState<'save' | 'rename' | 'delete' | null>(null);
  const [name, setName] = useState('');
  const importFile = useRef<HTMLInputElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const lockedRef = useRef(controlsLocked);
  lockedRef.current = controlsLocked;
  const builtins: readonly string[] = builtinPresetNames;
  const names = [...builtins, ...Object.keys(state.presets)];
  const current = String(state.values.preset);
  const set = (key: string, value: string | number | boolean) =>
    onStateChange((old) => ({ ...old, values: { ...old.values, [key]: value } }));
  const selectPreset = (preset: string) => {
    if (controlsLocked) return;
    onStateChange((old) => {
      const saved = Object.hasOwn(old.presets, preset) ? old.presets[preset] : undefined;
      const builtin = builtinPresetNames.find((name) => name === preset);
      if (!saved && !builtin) return old;
      const defaults = createSettingsState();
      const values = saved ?? createBuiltinPresetValues(builtin!, old.values);
      return applyPresetValues(
        old,
        { ...values, preset, expert: old.values.expert },
        Object.hasOwn(old.presetRouting, preset)
          ? old.presetRouting[preset]
          : defaults.audioRouting,
      );
    });
  };
  return (
    <>
      <strong>Preset</strong>
      <Select
        label="Preset"
        value={current}
        options={names.includes(current) ? names : [...names, current]}
        disabled={controlsLocked}
        onChange={selectPreset}
      />
      <Button
        disabled={controlsLocked}
        onClick={() => {
          setName('');
          setDialog('save');
        }}
      >
        {text('Kopie speichern…', 'Save a copy…')}
      </Button>
      <Menu
        label={text('Preset-Aktionen', 'Preset actions')}
        items={[
          {
            label: text('Umbenennen…', 'Rename…'),
            disabled: controlsLocked || builtins.includes(current),
            onClick: () => {
              setName(current);
              setDialog('rename');
            },
          },
          {
            label: text('Änderungen zurücksetzen', 'Reset changes'),
            icon: 'refresh',
            disabled: controlsLocked,
            onClick: () => selectPreset(current),
          },
          {
            label: text('Löschen', 'Delete'),
            icon: 'trash',
            disabled: controlsLocked || builtins.includes(current),
            onClick: () => setDialog('delete'),
          },
          {
            label: text('Exportieren…', 'Export…'),
            icon: 'send',
            onClick: () => {
              const blob = new Blob([serializeFixturePreset(state)], { type: 'application/json' });
              const url = URL.createObjectURL(blob),
                link = document.createElement('a');
              link.href = url;
              link.download = 'exosnap-preset.json';
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            },
          },
          {
            label: text('Importieren…', 'Import…'),
            disabled: controlsLocked,
            onClick: () => importFile.current?.click(),
          },
        ]}
      />
      <span className="exo-spacer" />
      <Switch
        label={text('Expertenmodus', 'Expert mode')}
        checked={Boolean(state.values.expert)}
        onChange={(value) => set('expert', value)}
      />
      <input
        ref={importFile}
        type="file"
        accept="application/json,.json"
        hidden
        disabled={controlsLocked}
        aria-label={text('Preset-Datei importieren', 'Import preset file')}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file || controlsLocked) return;
          try {
            if (file.size > 100000) throw new Error('Preset is too large.');
            const raw = await file.text();
            if (lockedRef.current) return;
            const parsed = parseFixturePreset(raw, [
              ...builtins,
              ...Object.keys(stateRef.current.presets),
            ]);
            onStateChange((old) => {
              if (
                lockedRef.current ||
                validatePresetName(parsed.name, [...builtins, ...Object.keys(old.presets)]).error
              )
                return old;
              const next = applyPresetValues(old, parsed.values, parsed.audioRouting);
              return {
                ...next,
                presets: { ...old.presets, [parsed.name]: { ...parsed.values } },
                presetRouting: {
                  ...old.presetRouting,
                  [parsed.name]: structuredClone(parsed.audioRouting),
                },
              };
            });
            onNotice(text('Beispiel-Preset importiert', 'Fixture preset imported'));
          } catch (error) {
            onNotice(
              error instanceof Error
                ? error.message
                : text('Import fehlgeschlagen', 'Import failed'),
            );
          }
        }}
      />
      <SettingsPresetNameDialog
        open={dialog === 'save' || dialog === 'rename'}
        renaming={dialog === 'rename'}
        disabled={controlsLocked}
        name={name}
        takenNames={dialog === 'rename' ? names.filter((item) => item !== current) : names}
        onNameChange={setName}
        onClose={() => setDialog(null)}
        onSave={() => {
          if (controlsLocked) return;
          const { name: nextName, error } = validatePresetName(
            name,
            dialog === 'rename' ? names.filter((item) => item !== current) : names,
          );
          if (error) return;
          onStateChange((old) => {
            const oldNames = [...builtins, ...Object.keys(old.presets)].filter(
              (item) => dialog !== 'rename' || item !== current,
            );
            if (validatePresetName(nextName, oldNames).error) return old;
            const presets = { ...old.presets },
              presetRouting = { ...old.presetRouting };
            if (dialog === 'rename') {
              delete presets[current];
              delete presetRouting[current];
            }
            const values = { ...old.values, preset: nextName };
            presets[nextName] = values;
            presetRouting[nextName] = structuredClone(old.audioRouting);
            return { ...old, values, presets, presetRouting };
          });
          setDialog(null);
          onNotice(text('Preset gespeichert', 'Preset saved'));
        }}
      />
      <Dialog
        open={dialog === 'delete'}
        title={text('Preset löschen', 'Delete preset')}
        onClose={() => setDialog(null)}
        footer={
          <>
            <Button onClick={() => setDialog(null)}>{text('Abbrechen', 'Cancel')}</Button>
            <Button
              tone="destructive"
              disabled={controlsLocked}
              onClick={() => {
                if (controlsLocked) return;
                onStateChange((old) => {
                  const presets = { ...old.presets },
                    presetRouting = { ...old.presetRouting };
                  delete presets[current];
                  delete presetRouting[current];
                  const defaults = createSettingsState();
                  return applyPresetValues(
                    { ...old, presets, presetRouting },
                    createBuiltinPresetValues('Default', old.values),
                    defaults.audioRouting,
                  );
                });
                setDialog(null);
              }}
            >
              {text('Löschen', 'Delete')}
            </Button>
          </>
        }
      >
        <p>{text(`„${current}“ wirklich löschen?`, `Delete “${current}”?`)}</p>
      </Dialog>
    </>
  );
}
