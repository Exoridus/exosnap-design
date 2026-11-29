import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Button,
  Checkbox,
  Dialog,
  Icon,
  Menu,
  SearchField,
  SegmentedControl,
  Select,
  TextField,
} from './index';
import { useText } from '../locales';
import {
  isSourceHidden,
  sourcePickerFixture,
  type CaptureSource,
  type SourceHideRule,
  type SourcePickerPreferences,
} from '../mocks/sourcePicker';
import './record-source-picker.css';

export function RecordSourcePicker({
  open,
  scenario = '',
  selectedId,
  selectedKind = 'display',
  sources: suppliedSources,
  preferences,
  onPreferencesChange,
  onCommit,
  onRegionPreset,
  onClose,
}: {
  open: boolean;
  scenario?: string;
  selectedId: string;
  selectedKind?: 'display' | 'window' | 'region';
  sources?: readonly CaptureSource[];
  preferences: SourcePickerPreferences;
  onPreferencesChange: (preferences: SourcePickerPreferences) => void;
  onCommit: (source: CaptureSource) => void;
  onRegionPreset: (aspect: number | null) => void;
  onClose: () => void;
}) {
  const text = useText();
  const fixture = useMemo(() => sourcePickerFixture(scenario), [scenario]);
  const sources = suppliedSources ?? fixture.sources;
  const [tab, setTab] = useState<string>(fixture.tab),
    [query, setQuery] = useState(fixture.query),
    [pendingId, setPendingId] = useState(selectedId);
  const [pendingPreset, setPendingPreset] = useState<string>('');
  const tabSelections = useRef<Record<string, string>>({});
  const wasOpen = useRef(false);
  const pickerRoot = useRef<HTMLDivElement>(null);
  const [shellHost, setShellHost] = useState<HTMLElement | null>(null);
  const [searchAvailable, setSearchAvailable] = useState(
    sources.filter((source) => source.kind === 'window').length > 3,
  );
  const [showHidden, setShowHidden] = useState(false),
    [filters, setFilters] = useState(fixture.filters),
    [rulesOpen, setRulesOpen] = useState(false);
  const [ruleCandidate, setRuleCandidate] = useState<{
    source: CaptureSource;
    kind: 'application' | 'title';
  } | null>(null);
  const [pattern, setPattern] = useState(''),
    [match, setMatch] = useState('contains'),
    [matchCase, setMatchCase] = useState(false),
    [allApps, setAllApps] = useState(false);
  useEffect(() => {
    setShellHost(open ? (pickerRoot.current?.closest<HTMLElement>('.app-shell') ?? null) : null);
  }, [open]);
  useEffect(() => {
    if (open && !wasOpen.current) {
      setPendingId(
        (scenario.startsWith('source-picker-') ? fixture.tab : selectedKind) === selectedKind
          ? selectedId
          : '',
      );
      pickerRoot.current?.querySelector<HTMLElement>('.exo-dialog')?.focus();
      setTab(scenario.startsWith('source-picker-') ? fixture.tab : selectedKind);
      setQuery(fixture.query);
      setFilters(fixture.filters);
      setSearchAvailable(sources.filter((source) => source.kind === 'window').length > 3);
      setPendingPreset('');
      tabSelections.current = { [selectedKind]: selectedId };
      setRulesOpen(false);
      setRuleCandidate(null);
    }
    wasOpen.current = open;
  }, [open, selectedId, selectedKind, fixture, scenario, sources]);
  useEffect(() => {
    if (sources.filter((source) => source.kind === 'window').length > 3) setSearchAvailable(true);
  }, [sources]);
  const windows = sources.filter((source) => source.kind === 'window');
  const searchMatchCount = windows.filter((source) =>
    `${source.title} ${source.application}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
  ).length;
  const hiddenCount = windows.filter((source) => isSourceHidden(source, preferences)).length;
  const rows = sources.filter(
    (source) =>
      source.kind === tab &&
      (tab !== 'window' ||
        ((showHidden || !isSourceHidden(source, preferences)) &&
          `${source.title} ${source.application}`
            .toLocaleLowerCase()
            .includes(query.toLocaleLowerCase()))),
  );
  const selectedSource = sources.find((source) => source.id === pendingId && source.kind === tab);
  const pendingMissing = !!pendingId && (!selectedSource || !selectedSource.available);
  const pending = sources.find(
    (source) =>
      source.id === pendingId &&
      source.kind === tab &&
      source.available &&
      (showHidden || !isSourceHidden(source, preferences)),
  );
  const choose = (id: string) => {
    const current = sources.find(
      (source) =>
        source.id === id &&
        source.available &&
        (showHidden || !isSourceHidden(source, preferences)),
    );
    if (!current) return;
    onCommit(current);
    onClose();
  };
  const presets = [
    { key: 'custom', label: text('Bereich zeichnen', 'Draw custom'), aspect: null },
    { key: '16:9', label: '16:9', aspect: 16 / 9 },
    { key: '9:16', label: '9:16', aspect: 9 / 16 },
    { key: '1:1', label: '1:1', aspect: 1 },
    { key: '4:5', label: '4:5', aspect: 4 / 5 },
  ];
  const choosePreset = (key: string) => {
    const preset = presets.find((item) => item.key === key);
    if (preset && sources.some((source) => source.kind === 'display' && source.available)) {
      onRegionPreset(preset.aspect);
      onClose();
    }
  };
  const selectTab = (next: string) => {
    tabSelections.current[tab] = pendingId;
    setTab(next);
    setPendingId(tabSelections.current[next] ?? '');
  };
  const footerStatus =
    tab === 'region'
      ? pendingPreset
        ? text(
            `Ausgewählt: ${presets.find((preset) => preset.key === pendingPreset)?.label}`,
            `Selected: ${presets.find((preset) => preset.key === pendingPreset)?.label}`,
          )
        : text('Bereichs-Preset wählen', 'Select a region preset')
      : pendingMissing
        ? text(
            'Die ausgewählte Quelle ist nicht mehr verfügbar.',
            'Selected source is no longer available.',
          )
        : pending
          ? text(`Ausgewählt: ${pending.title}`, `Selected: ${pending.title}`)
          : text(
              'Wählen Sie einen Bildschirm, ein Fenster oder einen Bereich aus.',
              'Select a display, window, or region.',
            );
  const startRule = (source: CaptureSource, kind: 'application' | 'title') => {
    setRuleCandidate({ source, kind });
    setPattern(kind === 'application' ? source.application : source.title);
    setMatch(kind === 'application' ? 'exact' : 'contains');
    setMatchCase(false);
    setAllApps(false);
  };
  if (!open) return null;
  return (
    <div
      className="record-source-picker"
      data-shell-host={shellHost ? true : undefined}
      ref={pickerRoot}
    >
      {shellHost &&
        createPortal(
          <div className="source-picker-shell-backdrop" onPointerDown={onClose} />,
          shellHost,
        )}
      <Dialog
        open={open}
        title={text('Aufnahmequelle', 'Choose capture source')}
        onClose={onClose}
        footer={
          <>
            <span className="source-picker-count" data-warning={pendingMissing || undefined}>
              {footerStatus}
            </span>
            <span className="exo-spacer" />
            <Button onClick={onClose}>{text('Abbrechen', 'Cancel')}</Button>
            <Button
              tone="primary"
              disabled={tab === 'region' ? !pendingPreset : !pending}
              onClick={() => (tab === 'region' ? choosePreset(pendingPreset) : choose(pendingId))}
            >
              {text('Quelle verwenden', 'Use source')}
            </Button>
          </>
        }
      >
        <div className="source-picker-toolbar">
          <SegmentedControl
            label={text('Quellentyp', 'Source type')}
            value={tab}
            onChange={selectTab}
            options={[
              { value: 'display', label: text('Bildschirme', 'Displays') },
              { value: 'window', label: text('Fenster', 'Windows') },
              { value: 'region', label: text('Bereich', 'Region') },
            ]}
          />
          {tab === 'window' && (
            <div className="source-picker-search">
              {searchAvailable && (
                <SearchField
                  label={text('Fenster suchen', 'Search windows')}
                  value={query}
                  onChange={setQuery}
                  placeholder={text('Fenster suchen...', 'Search windows...')}
                />
              )}
              {searchAvailable && (
                <span className="source-picker-match-count">
                  {text(`${searchMatchCount} Suchtreffer`, `${searchMatchCount} search matches`)}
                </span>
              )}
              <Button
                quiet
                size="compact"
                aria-expanded={filters}
                onClick={() => setFilters(!filters)}
              >
                {text('Fensterfilter', 'Window filters')}
              </Button>
              {filters && (
                <div className="source-picker-filter-panel">
                  <Checkbox
                    label={text(
                      `Ausgeblendete anzeigen (${hiddenCount})`,
                      `Show hidden (${hiddenCount})`,
                    )}
                    checked={showHidden}
                    onChange={setShowHidden}
                  />
                  <Button
                    quiet
                    onClick={() => {
                      setFilters(false);
                      setRulesOpen(true);
                    }}
                  >
                    {text('Ausblendungsregeln', 'Hidden rules')}
                  </Button>
                  <p>
                    {text(
                      'Wenn Sie ein Fenster hier ausblenden, wird es bei einer Bildschirmaufnahme weiterhin erfasst.',
                      'Hiding a window here does not hide it from a display recording.',
                    )}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="source-picker-results exo-scroll">
          <p className="source-picker-eyebrow">
            {tab === 'display'
              ? text('Bildschirme', 'Displays')
              : tab === 'window'
                ? text('Fenster / Anwendungen', 'Windows / Applications')
                : text('Bereich', 'Region')}
          </p>
          {tab === 'region' ? (
            <>
              <p className="source-picker-region-caption">
                {sources.some((source) => source.kind === 'display')
                  ? text(
                      'Ein Preset startet ein bearbeitbares Rechteck auf Display 1.',
                      'A preset starts an editable rectangle on Display 1.',
                    )
                  : text('Wählen Sie zuerst einen Bildschirm.', 'Select a display first.')}
              </p>
              <div className="source-picker-presets">
                {presets.map((preset) => (
                  <button
                    type="button"
                    key={preset.key}
                    aria-pressed={pendingPreset === preset.key}
                    disabled={
                      !sources.some((source) => source.kind === 'display' && source.available)
                    }
                    onClick={() => setPendingPreset(preset.key)}
                    onDoubleClick={() => choosePreset(preset.key)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        choosePreset(preset.key);
                      }
                    }}
                  >
                    {preset.aspect === null ? (
                      <Icon name="region" size={30} />
                    ) : (
                      <span
                        style={{
                          width: Math.min(88, 56 * preset.aspect),
                          height: Math.min(56, 88 / preset.aspect),
                        }}
                      />
                    )}
                    <strong>{preset.label}</strong>
                  </button>
                ))}
              </div>
            </>
          ) : rows.length ? (
            <div className="source-picker-native-grid" data-kind={tab} data-count={rows.length}>
              {rows.map((source, index) => (
                <div
                  className="source-picker-card"
                  key={source.id}
                  data-hidden={isSourceHidden(source, preferences) || undefined}
                >
                  <button
                    type="button"
                    data-source-id={source.id}
                    className="source-choice"
                    aria-label={`${source.title} ${source.application}`.trim()}
                    aria-pressed={pendingId === source.id}
                    disabled={!source.available}
                    onClick={() => setPendingId(source.id)}
                    onDoubleClick={() => choose(source.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        choose(source.id);
                        return;
                      }
                      const grid = event.currentTarget.closest('.source-picker-native-grid');
                      const columns = grid
                        ? getComputedStyle(grid).gridTemplateColumns.split(' ').length
                        : 1;
                      const offset =
                        event.key === 'ArrowRight'
                          ? 1
                          : event.key === 'ArrowLeft'
                            ? -1
                            : event.key === 'ArrowDown'
                              ? columns
                              : event.key === 'ArrowUp'
                                ? -columns
                                : 0;
                      const next =
                        event.key === 'Home'
                          ? 0
                          : event.key === 'End'
                            ? rows.length - 1
                            : index + offset;
                      if (offset || ['Home', 'End'].includes(event.key)) {
                        event.preventDefault();
                        const item = rows[Math.max(0, Math.min(rows.length - 1, next))];
                        grid
                          ?.querySelector<HTMLButtonElement>(`[data-source-id="${item.id}"]`)
                          ?.focus();
                      }
                    }}
                  >
                    <div className="source-thumb">
                      <CaptureTargetThumbnail />
                    </div>
                    <span>
                      <strong>{source.title}</strong>
                    </span>
                    <small>{source.application || '\u00a0'}</small>
                  </button>
                  {source.kind === 'window' && (
                    <Menu
                      label={text(
                        `Fenster ausblenden: ${source.title}`,
                        `Window hide options: ${source.title}`,
                      )}
                      items={[
                        {
                          label: text(
                            'Dieses Fenster bis zum Neustart ausblenden',
                            'Hide this window until restart',
                          ),
                          onClick: () =>
                            onPreferencesChange({
                              ...preferences,
                              hiddenIds: [...new Set([...preferences.hiddenIds, source.id])],
                            }),
                        },
                        {
                          label: text('Fenster nach Titel ausblenden…', 'Hide windows by title…'),
                          onClick: () => startRule(source, 'title'),
                        },
                        {
                          label: text('Diese Anwendung ausblenden…', 'Hide this application…'),
                          onClick: () => startRule(source, 'application'),
                        },
                      ]}
                    />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="source-picker-empty">
              {tab === 'display'
                ? text('Keine Bildschirme gefunden.', 'No displays found.')
                : !windows.length
                  ? text('Keine Fenster für die Aufnahme vorhanden.', 'No windows to capture.')
                  : searchMatchCount === 0
                    ? text(
                        'Keine Fenster entsprechen Ihrer Suche.',
                        'No windows match your search.',
                      )
                    : text(
                        'Keine sichtbaren Fenster. Blenden Sie ausgeblendete Fenster ein, um sie zu überprüfen.',
                        'No visible windows. Show hidden windows to review them.',
                      )}
            </p>
          )}
        </div>
      </Dialog>
      <Dialog
        open={open && rulesOpen}
        title={text('Regeln zum Ausblenden von Fenstern', 'Hidden window rules')}
        onClose={() => setRulesOpen(false)}
        footer={<Button onClick={() => setRulesOpen(false)}>{text('Fertig', 'Done')}</Button>}
      >
        <div className="source-picker-rules">
          {preferences.rules.length ? (
            preferences.rules.map((rule) => (
              <div key={rule.id}>
                <span>
                  {rule.kind === 'application'
                    ? text('Anwendung', 'Application')
                    : text('Titel', 'Title')}
                  : {rule.pattern}
                </span>
                <Button
                  size="compact"
                  onClick={() =>
                    onPreferencesChange({
                      ...preferences,
                      rules: preferences.rules.filter((item) => item.id !== rule.id),
                    })
                  }
                >
                  {text('Entfernen', 'Remove')}
                </Button>
              </div>
            ))
          ) : (
            <p>{text('Keine gespeicherten Regeln.', 'No saved rules.')}</p>
          )}
        </div>
      </Dialog>
      <Dialog
        open={open && !!ruleCandidate}
        title={
          ruleCandidate?.kind === 'application'
            ? text(
                `Alle Fenster von ${ruleCandidate.source.application} ausblenden?`,
                `Hide all windows from ${ruleCandidate.source.application}?`,
              )
            : text('Fenster nach Titel ausblenden', 'Hide windows by title')
        }
        onClose={() => setRuleCandidate(null)}
        footer={
          <>
            <Button onClick={() => setRuleCandidate(null)}>{text('Abbrechen', 'Cancel')}</Button>
            <Button
              tone="primary"
              disabled={!pattern.trim()}
              onClick={() => {
                if (!ruleCandidate || !pattern.trim()) return;
                const rule: SourceHideRule = {
                  id: `${ruleCandidate.kind}:${ruleCandidate.source.id}:${pattern}`,
                  kind: ruleCandidate.kind,
                  pattern,
                  match: match === 'exact' ? 'exact' : 'contains',
                  matchCase,
                  application:
                    ruleCandidate.kind === 'title' && !allApps
                      ? ruleCandidate.source.application
                      : undefined,
                };
                onPreferencesChange({
                  ...preferences,
                  rules: [...preferences.rules.filter((item) => item.id !== rule.id), rule],
                });
                setRuleCandidate(null);
              }}
            >
              {text('Ausblenden', 'Hide')}
            </Button>
          </>
        }
      >
        {ruleCandidate?.kind === 'title' ? (
          <div className="exo-stack">
            <TextField
              label={text('Titelmuster', 'Title pattern')}
              value={pattern}
              onChange={setPattern}
            />
            <Select
              label={text('Übereinstimmung', 'Match')}
              value={match}
              onChange={setMatch}
              options={[
                { value: 'contains', label: text('Enthält', 'Contains') },
                { value: 'exact', label: text('Exakt', 'Exact') },
              ]}
            />
            <Checkbox
              label={text('Groß-/Kleinschreibung beachten', 'Match case')}
              checked={matchCase}
              onChange={setMatchCase}
            />
            <Checkbox
              label={text('Auf alle Anwendungen anwenden', 'Match all applications')}
              checked={allApps}
              onChange={setAllApps}
            />
          </div>
        ) : (
          <p>
            {text(
              'Diese Regel gilt auch für zukünftige Fenster dieser Anwendung.',
              'This rule also applies to future windows from this application.',
            )}
          </p>
        )}
      </Dialog>
    </div>
  );
}

/** Original deterministic still painted by QuickApplication.cpp's visual harness. */
export function CaptureTargetThumbnail() {
  return (
    <svg
      className="capture-target-thumbnail"
      viewBox="0 0 480 270"
      role="img"
      aria-label="Synthetic source preview"
    >
      <rect width="480" height="270" fill="#20394c" />
      <rect x="16" y="16" width="448" height="28" fill="#3e647b" />
      <rect x="16" y="60" width="136" height="194" fill="#2b4c5e" />
      <rect x="168" y="60" width="296" height="90" fill="#487d8b" />
      <text
        x="316"
        y="205"
        textAnchor="middle"
        fill="white"
        fontSize="10"
        fontFamily="Hanken Grotesk, sans-serif"
      >
        Synthetic preview
      </text>
    </svg>
  );
}
