import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from './index';
import { useText } from '../locales';
import './hotkey-capture.css';

export interface HotkeyCaptureFieldProps {
  label: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  onChange?: (binding: string) => void;
  validate?: (binding: string) => string | undefined;
}

/** Captures a local design-fixture chord. Native global registration remains C++ owned. */
export function HotkeyCaptureField({
  label,
  value,
  defaultValue = '',
  disabled,
  onChange,
  validate,
}: HotkeyCaptureFieldProps) {
  const text = useText();
  const [local, setLocal] = useState(defaultValue);
  const binding = value ?? local;
  const [capturing, setCapturing] = useState(false);
  const [held, setHeld] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState('');
  const field = useRef<HTMLDivElement>(null);
  const clear = useRef<HTMLButtonElement>(null);
  const description = useId();
  const modifiers = (event: KeyboardEvent) =>
    [
      event.ctrlKey && 'Ctrl',
      event.altKey && 'Alt',
      event.shiftKey && 'Shift',
      event.metaKey && 'Win',
    ].filter(Boolean) as string[];
  const commit = (next: string) => {
    setLocal(next);
    onChange?.(next);
  };
  const shown = error ? attempt.split('+') : capturing ? held : binding.split('+').filter(Boolean);
  return (
    <div className="exo-shortcut" data-error={!!error} data-disabled={disabled}>
      <div
        ref={field}
        role="textbox"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-readonly="true"
        aria-disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={description}
        onFocus={() => {
          setCapturing(true);
          setHeld([]);
        }}
        onBlur={() => {
          setCapturing(false);
          setHeld([]);
        }}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.metaKey) return;
          event.preventDefault();
          event.stopPropagation();
          if (['Control', 'Alt', 'Shift', 'Meta'].includes(event.key)) {
            setHeld(modifiers(event));
            return;
          }
          if (event.key === 'Escape' && !modifiers(event).length) {
            setHeld([]);
            setError('');
            return;
          }
          if (event.repeat || event.key === 'Unidentified') return;
          const key =
            event.key === ' '
              ? 'Space'
              : event.key.length === 1
                ? event.key.toUpperCase()
                : event.key;
          const chord = [...modifiers(event), key].join('+');
          const refused = validate?.(chord);
          setAttempt(chord);
          setError(refused ?? '');
          setHeld([]);
          if (!refused) commit(chord);
          queueMicrotask(() => clear.current?.focus());
        }}
        onKeyUp={(event) => {
          if (['Control', 'Alt', 'Shift', 'Meta'].includes(event.key)) setHeld(modifiers(event));
        }}
      >
        {shown.length ? (
          shown.map((key, index) => <kbd key={`${key}-${index}`}>{key}</kbd>)
        ) : (
          <span className="exo-shortcut-placeholder">
            {capturing
              ? text('Tastenkombination drücken', 'Press a key combination')
              : text('Nicht festgelegt', 'Not set')}
          </span>
        )}
      </div>
      {(binding || error) && (
        <button
          type="button"
          ref={clear}
          disabled={disabled}
          aria-label={
            error
              ? text('Diese Kombination verwerfen', 'Discard this combination')
              : `${text('Löschen:', 'Clear')} ${label}`
          }
          onClick={() => {
            if (!error) {
              commit('');
              field.current?.focus();
            }
            setError('');
            setAttempt('');
          }}
        >
          <Icon name="close" size={12} />
        </button>
      )}
      <span id={description} className="exo-sr-only">
        {error ||
          (capturing
            ? text('Tab wechselt zum nächsten Feld.', 'Tab moves to the next field.')
            : binding || text('Nicht festgelegt', 'Not set'))}
      </span>
    </div>
  );
}
