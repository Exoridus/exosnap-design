import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Dispatch,
} from 'react';
import {
  AudioMeter,
  Badge,
  Brand,
  Button,
  Card,
  Checkbox,
  Disclosure,
  Icon,
  IconButton,
  KeyValueTable,
  Notice,
  PipelineFlow,
  Progress,
  SearchField,
  Select,
  StatusPill,
  StatusTile,
  Switch,
  TextField,
} from '../components';
import { Editable } from '../inspector/Editable';
import { useT, useText } from '../locales';
import './auxiliary.css';
import { useEnvironment } from '../workflows/environment';
import { RegionSelection } from './RegionSelection';
import { LedgerCard } from '../components/LedgerCard';
import { useTheme } from '../tokens/theme';
import {
  createLedgerSession,
  isLedgerScenario,
  ledgerLogs,
  ledgerRows,
  ledgerSessionReducer,
  type LedgerSessionAction,
  type LedgerSessionState,
} from '../mocks/ledger';

interface LogRecord {
  time: string;
  level: string;
  area: string;
  message: string;
  entryId?: string;
}
const logRecords: LogRecord[] = [
  {
    time: '12:00:00.000',
    level: 'info',
    area: 'Application',
    message: 'ExoSnap 0.11.0 initialized',
  },
  {
    time: '12:00:00.025',
    level: 'info',
    area: 'Capture',
    message: 'Windows Graphics Capture ready · Display 1',
  },
  {
    time: '12:00:00.041',
    level: 'info',
    area: 'Video',
    message: 'AV1 hardware encoder available · 1920×1080 · 60 fps',
  },
  {
    time: '12:00:00.058',
    level: 'info',
    area: 'Audio',
    message: 'WASAPI endpoint ready · 48 kHz · Stereo',
  },
  {
    time: '12:00:01.020',
    level: 'warning',
    area: 'Audio',
    message: 'Input endpoint changed · using default device',
  },
  {
    time: '12:00:03.110',
    level: 'info',
    area: 'Session',
    message: 'Recording started · session-001',
  },
  { time: '12:00:04.089', level: 'warning', area: 'Video', message: 'Frame delayed · 18.4 ms' },
  {
    time: '12:00:08.004',
    level: 'error',
    area: 'Storage',
    message: 'Write check failed · synthetic error scenario',
  },
  {
    time: '12:00:09.002',
    level: 'info',
    area: 'Storage',
    message: 'Retry successful · output ready',
  },
  {
    time: '12:00:12.500',
    level: 'info',
    area: 'Session',
    message: 'Recording stopped · 750 frames · no lost audio packets',
  },
];
export function Logs({
  records = logRecords,
  initialQuery = '',
}: {
  records?: readonly LogRecord[];
  initialQuery?: string;
} = {}) {
  const t = useT(),
    text = useText();
  const [query, setQuery] = useState(initialQuery);
  const [level, setLevel] = useState('all');
  const [area, setArea] = useState('all');
  const [copied, setCopied] = useState(false);
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setQuery(initialQuery);
    setLevel('all');
    setArea('all');
    if (initialQuery) controls.current?.querySelector('input')?.focus({ preventScroll: true });
  }, [initialQuery]);
  const rows = useMemo(
    () =>
      records.filter(
        (r) =>
          (level === 'all' || r.level === level) &&
          (area === 'all' || r.area === area) &&
          `${r.message} ${r.area} ${r.entryId ?? ''}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [query, level, area, records],
  );
  return (
    <Editable
      id="logs.root"
      name="ExoLogView"
      source="app/quick/ExoSnap/Quick/ExoLogView.qml"
      layout="flex"
      container
      className="logs-view"
    >
      <div ref={controls} className="log-controls">
        <SearchField placeholder={t('search')} value={query} onChange={setQuery} />
        <Select
          label={text('Schweregrad', 'Severity')}
          value={level}
          options={[
            { value: 'all', label: t('all') },
            { value: 'info', label: 'Info' },
            { value: 'warning', label: t('warning') },
            { value: 'error', label: t('error') },
          ]}
          onChange={setLevel}
        />
        <Select
          label={text('Bereich', 'Area')}
          value={area}
          options={['all', 'Capture', 'Video', 'Audio', 'Storage', 'Session']}
          onChange={setArea}
        />
        <Button
          icon="copy"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                rows.map((r) => `${r.time} [${r.level}] ${r.area}: ${r.message}`).join('\n'),
              );
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? text('Kopiert', 'Copied') : text('Kopieren', 'Copy')}
        </Button>
      </div>
      <div className="log-count">
        {rows.length}{' '}
        {text('Einträge · synthetische Diagnosedaten', 'entries · synthetic diagnostic data')}
      </div>
      <div className="log-table exo-scroll" role="log" aria-label={t('logs')}>
        {rows.map((r) => (
          <div
            className="log-line"
            key={`${r.entryId ?? r.area}-${r.time}`}
            data-log-entry-id={r.entryId}
          >
            <time>{r.time}</time>
            <Badge
              tone={r.level === 'error' ? 'error' : r.level === 'warning' ? 'warning' : 'neutral'}
            >
              {r.level}
            </Badge>
            <span>{r.area}</span>
            <p>{r.message}</p>
          </div>
        ))}
        {!rows.length && (
          <p className="log-empty">{text('Keine passenden Einträge', 'No matching entries')}</p>
        )}
      </div>
    </Editable>
  );
}
export function Diagnostics({
  scenario = 'diagnostics-healthy',
  ledgerState,
  dispatchLedger: externalDispatch,
  onOpenAt,
  onAssistedFix,
}: {
  scenario?: string;
  ledgerState?: LedgerSessionState;
  dispatchLedger?: Dispatch<LedgerSessionAction>;
  onOpenAt?: (startMs: number) => void;
  onAssistedFix?: (fixId: string) => void;
}) {
  const text = useText(),
    t = useT(),
    { locale } = useTheme();
  const [tab, setTab] = useState(scenario.includes('logs') ? 'logs' : 'overview');
  const [localDegraded, setDegraded] = useState(
    scenario.includes('degraded') || scenario.includes('issue'),
  );
  const [refreshed, setRefreshed] = useState(false);
  const [internalLedger, reduceLedger] = useReducer(
    ledgerSessionReducer,
    scenario,
    createLedgerSession,
  );
  const ledger = ledgerState ?? internalLedger;
  const dispatchLedger = externalDispatch ?? reduceLedger;
  const hasLedger = isLedgerScenario(scenario);
  const entries = ledgerRows(ledger, locale);
  const degraded = hasLedger
    ? ledger.entries.some((entry) => entry.entryId === 'rec.audio.degraded' && entry.active)
    : localDegraded;
  const [logFilter, setLogFilter] = useState('');
  const ledgerControls = useRef<HTMLDivElement>(null);
  const restoreFixtureFocus = useRef(false);
  useLayoutEffect(() => {
    if (!restoreFixtureFocus.current) return;
    restoreFixtureFocus.current = false;
    ledgerControls.current?.querySelector<HTMLButtonElement>('[data-ledger-reset]')?.focus();
  }, [ledger.phase]);
  const sessionLogs = useMemo(
    () => (hasLedger ? [...logRecords, ...ledgerLogs(ledger)] : logRecords),
    [ledger, hasLedger],
  );
  useEffect(() => {
    if (!ledgerState) reduceLedger({ type: 'reset', scenario });
  }, [scenario, ledgerState]);
  return (
    <Editable
      id="diagnostics.root"
      name="DiagnosticsPage"
      source="app/quick/ExoSnap/Quick/DiagnosticsPage.qml"
      container
      layout="flex"
      className="diagnostics-page"
    >
      <header className="page-heading">
        <div>
          <h1>{t('diagnostics')}</h1>
          <p>
            {text('Status, Pipeline und Aufnahmesitzung', 'Status, pipeline and recording session')}
          </p>
        </div>
        <div className="exo-row">
          <Button selected={tab === 'overview'} onClick={() => setTab('overview')}>
            {text('Übersicht', 'Overview')}
          </Button>
          <Button
            selected={tab === 'logs'}
            onClick={() => {
              setLogFilter('');
              setTab('logs');
            }}
          >
            {t('logs')}
          </Button>
          <IconButton
            icon="refresh"
            label={text('Aktualisieren', 'Refresh')}
            onClick={() => setRefreshed(true)}
          />
        </div>
      </header>
      {refreshed && (
        <Notice
          title={text('Diagnose aktualisiert', 'Diagnostics refreshed')}
          tone="success"
          onClose={() => setRefreshed(false)}
        />
      )}
      {tab === 'logs' ? (
        <Logs records={sessionLogs} initialQuery={logFilter} />
      ) : (
        <div className="diagnostics-scroll exo-scroll">
          <Editable
            id="diagnostics.status-grid"
            name="DiagnosticStatusTiles"
            layout="grid"
            container
            className="diagnostics-grid"
          >
            {[
              { title: 'Capture', value: 'WGC · Display 1' },
              { title: 'Video', value: 'AV1 · 60 fps' },
              {
                title: 'Audio',
                value: degraded ? text('Eingeschränkt', 'Degraded') : 'WASAPI · 48 kHz',
              },
              { title: text('Ausgabe', 'Output'), value: 'MKV · Ready' },
            ].map((tile, i) => (
              <Editable
                key={tile.title}
                id={`diagnostics.tile.${i}`}
                name={`${tile.title}StatusTile`}
                container
              >
                <StatusTile
                  title={tile.title}
                  value={tile.value}
                  tone={i === 2 && degraded ? 'warning' : 'success'}
                >
                  <small className="exo-muted">
                    {i === 0
                      ? '1920 × 1080'
                      : i === 1
                        ? '16.7 ms / frame'
                        : i === 2
                          ? '2 channels · 0.0 ms drift'
                          : '4.2 GB / hour'}
                  </small>
                </StatusTile>
              </Editable>
            ))}
          </Editable>
          {degraded && !hasLedger && (
            <Notice title={t('deviceUnavailable')} tone="warning">
              {text(
                'Ein Audiogerät wurde getrennt. Wähle ein verfügbares Ersatzgerät.',
                'An audio device disconnected. Select an available replacement.',
              )}
              <Button size="compact" style={{ marginTop: 10 }} onClick={() => setDegraded(false)}>
                {text('Standardgerät verwenden', 'Use default device')}
              </Button>
            </Notice>
          )}
          {hasLedger && (
            <Editable
              id="diagnostics.ledger"
              name="SessionLedger"
              source="app/quick/ExoSnap/Quick/DiagnosticsPage.qml"
              container
              layout="flex"
            >
              <section
                className="diagnostics-ledger"
                aria-label={text('Synthetisches Sitzungsprotokoll', 'Synthetic session ledger')}
              >
                <header className="diagnostics-ledger-heading">
                  <h2>
                    {ledger.phase === 'current'
                      ? text('In dieser Session beobachtet', 'Observed in this session')
                      : text('Letzte Sitzung', 'Last session')}
                  </h2>
                  <p>
                    {ledger.phase === 'current'
                      ? text(
                          'bleibt bis Stopp · Reihenfolge = zuerst gesehen',
                          'stays until Stop · order = first seen',
                        )
                      : text(
                          'Eingefrorene Belege · nach Budgetüberschreitung',
                          'Frozen evidence · ordered by budget overrun',
                        )}
                  </p>
                </header>
                <p className="diagnostics-ledger-fixture-note">
                  {text(
                    'Synthetisches Sitzungsbeispiel · keine Live-Messungen. Die Aktionen öffnen lokale Protokolle, Editor und Audioeinstellungen.',
                    'Synthetic session example · no live measurements. Actions open local logs, the Editor and Audio settings.',
                  )}
                </p>
                {entries.map((entry) => (
                  <Editable
                    key={entry.entryId}
                    id={`diagnostics.ledger.${entry.entryId}`}
                    name="ExoLedgerCard"
                    source="app/quick/ExoSnap/Quick/ExoLedgerCard.qml"
                  >
                    <LedgerCard
                      {...entry}
                      onExpandedChange={(expanded) =>
                        dispatchLedger({ type: 'expand', entryId: entry.entryId, expanded })
                      }
                      onShowInLog={(entryId) => {
                        setLogFilter(entryId);
                        setTab('logs');
                      }}
                      onOpenAt={onOpenAt}
                      onAssistedFix={onAssistedFix}
                    />
                  </Editable>
                ))}
                <div ref={ledgerControls} className="diagnostics-ledger-controls">
                  {ledger.phase === 'current' && (
                    <>
                      <Button
                        size="compact"
                        disabled={!degraded}
                        onClick={() =>
                          dispatchLedger({ type: 'settle', entryId: 'rec.audio.degraded' })
                        }
                      >
                        {text('Beruhigung simulieren', 'Simulate condition settling')}
                      </Button>
                      <Button
                        size="compact"
                        onClick={() => {
                          restoreFixtureFocus.current = true;
                          dispatchLedger({ type: 'stop' });
                        }}
                      >
                        {text('Beispielsitzung stoppen', 'Stop fixture session')}
                      </Button>
                    </>
                  )}
                  <Button
                    data-ledger-reset
                    size="compact"
                    quiet
                    onClick={() =>
                      dispatchLedger({ type: 'reset', scenario: 'diagnostics-ledger' })
                    }
                  >
                    {text('Beispiel zurücksetzen', 'Reset fixture')}
                  </Button>
                </div>
              </section>
            </Editable>
          )}
          <Editable id="diagnostics.pipeline" name="ExoPipelineFlow" container>
            <Card title={text('Aufnahme-Pipeline', 'Recording pipeline')}>
              <PipelineFlow steps={['Capture', 'Frames', 'Encoder', 'Muxer', 'File']} current={4} />
              <KeyValueTable
                rows={[
                  { label: text('Backend', 'Backend'), value: 'Windows Graphics Capture' },
                  { label: text('Videopfad', 'Video path'), value: 'GPU → AV1 → MKV' },
                  { label: text('Audiopfad', 'Audio path'), value: 'WASAPI → Resample → Opus' },
                ]}
              />
            </Card>
          </Editable>
          <div className="diagnostics-pair">
            <Editable id="diagnostics.session" name="ExoLastSessionCard" container>
              <Card title={text('Letzte Sitzung', 'Last session')} subtitle="session-001">
                <KeyValueTable
                  rows={[
                    { label: t('duration'), value: '00:12.500' },
                    { label: 'Frames', value: '750 / 750' },
                    { label: text('Verlorene Pakete', 'Lost packets'), value: '0' },
                    { label: text('Längste Audiolücke', 'Longest audio gap'), value: '0.0 ms' },
                  ]}
                />
              </Card>
            </Editable>
            <Editable id="diagnostics.audio" name="AudioDiagnostics" container>
              <Card title={text('Audio-Monitor', 'Audio monitor')}>
                <div className="exo-stack">
                  <AudioMeter label="System" value={73} />
                  <AudioMeter label={t('microphone')} value={degraded ? 0 : 36} />
                  <Disclosure
                    title={text('Gerätedetails', 'Device details')}
                    initialOpen={scenario.includes('expanded')}
                  >
                    <KeyValueTable
                      rows={[
                        { label: 'Sample rate', value: '48,000 Hz' },
                        { label: 'Buffer', value: '10 ms' },
                        { label: 'Format', value: '32-bit float' },
                      ]}
                    />
                  </Disclosure>
                </div>
              </Card>
            </Editable>
          </div>
          <Card title={text('Umgebung', 'Environment')}>
            <Disclosure
              title={text('Systeminformationen', 'System information')}
              initialOpen={scenario.includes('expanded')}
            >
              <KeyValueTable
                rows={[
                  { label: 'ExoSnap', value: '0.11.0' },
                  { label: 'OS', value: 'Windows 11 · synthetic fixture' },
                  { label: 'Graphics API', value: 'Direct3D 11' },
                  { label: 'Encoder', value: 'Hardware AV1' },
                ]}
              />
            </Disclosure>
            {!hasLedger && (
              <Disclosure title={text('Fehler simulieren', 'Simulate a failure')}>
                <Switch
                  label={text('Audiogerät nicht verfügbar', 'Audio device unavailable')}
                  checked={degraded}
                  onChange={setDegraded}
                />
              </Disclosure>
            )}
          </Card>
        </div>
      )}
    </Editable>
  );
}
export function About() {
  const text = useText();
  return (
    <Editable
      id="about.root"
      name="AboutPage"
      source="app/quick/ExoSnap/Quick/AboutPage.qml"
      className="about-page exo-scroll"
      container
    >
      <div className="about-header">
        <Brand size={44} wordmark={false} />
        <h1>ExoSnap</h1>
        <p>{text('Aufnehmen. Bearbeiten. Teilen.', 'Record. Edit. Share.')}</p>
        <Badge>Version 0.11.0</Badge>
      </div>
      <Card title={text('Anwendung', 'Application')}>
        <KeyValueTable
          rows={[
            { label: 'Version', value: '0.11.0' },
            { label: 'Commit', value: <code>69a17774</code> },
            { label: text('Plattform', 'Platform'), value: 'Windows · Qt Quick / QML' },
            { label: text('Lizenz', 'License'), value: 'GNU GPL v3' },
          ]}
        />
        <div className="exo-row" style={{ marginTop: 18 }}>
          <a
            className="exo-button"
            href="https://github.com/Exoridus/exosnap"
            target="_blank"
            rel="noreferrer"
          >
            GitHub <Icon name="external-link" size={14} />
          </a>
          <a
            className="exo-button"
            href="https://github.com/Exoridus/exosnap/releases"
            target="_blank"
            rel="noreferrer"
          >
            {text('Alle Releases', 'All releases')} <Icon name="external-link" size={14} />
          </a>
        </div>
      </Card>
      <Card title={text('Danksagungen', 'Acknowledgements')}>
        <KeyValueTable
          rows={[
            { label: 'UI', value: 'Qt Quick · Hanken Grotesk · IBM Plex Mono' },
            { label: 'Design Studio', value: 'React · Storybook · TypeScript' },
            {
              label: text('Native Basis', 'Native baseline'),
              value: 'ExoSnap 0.11.0 · 28 November 2026',
            },
          ]}
        />
      </Card>
    </Editable>
  );
}
export type AuxiliarySurface =
  'setup' | 'updater' | 'region' | 'hud' | 'countdown' | 'notifications' | 'gamepad' | 'recovery';
export function Auxiliary({
  surface = 'setup',
  scenario = '',
}: {
  surface?: AuxiliarySurface;
  scenario?: string;
}) {
  const text = useText(),
    t = useT();
  const [phase, setPhase] = useState(
    scenario.includes('done')
      ? 'done'
      : scenario.includes('failed')
        ? 'failed'
        : surface === 'updater' || scenario.includes('progress')
          ? 'running'
          : 'ready',
  );
  const [progress, setProgress] = useState(phase === 'done' ? 100 : 26);
  const [folder, setFolder] = useState('C:\\Program Files\\ExoSnap');
  const [shortcut, setShortcut] = useState(true);
  const [count, setCount] = useState(3);
  const [paused, setPaused] = useState(false);
  const [pressed, setPressed] = useState('');
  const { setReference } = useEnvironment();
  useEffect(() => {
    if (surface !== 'region') setReference(surface, phase);
  }, [setReference, surface, phase]);
  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(
      () =>
        setProgress((p) => {
          if (p >= 100) {
            setPhase('done');
            return 100;
          }
          return Math.min(100, p + 4);
        }),
      400,
    );
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => {
    if (surface !== 'countdown' || count <= 0 || phase !== 'running') return;
    const id = setTimeout(() => setCount((v) => v - 1), 1000);
    return () => clearTimeout(id);
  }, [surface, count, phase]);
  if (surface === 'gamepad')
    return (
      <Editable
        id="gamepad.root"
        name="GamepadOverlay"
        source="app/quick/ExoSnap/Quick/GamepadOverlayControls.qml"
        className="overlay-stage"
        container
      >
        <div
          className="gamepad-demo"
          onKeyDown={(e) => setPressed(e.key.toUpperCase())}
          onKeyUp={() => setPressed('')}
          tabIndex={0}
          aria-label="Synthetic gamepad input preview"
        >
          <svg viewBox="0 0 420 240" aria-hidden="true">
            <path
              d="M98 38Q67 31 52 73L18 182Q13 222 44 225Q67 228 111 165H309Q354 230 379 224Q406 216 400 182L368 74Q356 35 322 38Z"
              fill="var(--exo-surface-raised)"
              stroke="var(--exo-line-strong)"
              strokeWidth="3"
            />
            <rect x="76" y="86" width="62" height="20" rx="4" fill="var(--exo-text-dim)" />
            <rect x="97" y="65" width="20" height="62" rx="4" fill="var(--exo-text-dim)" />
            <circle cx="161" cy="151" r="24" fill="var(--exo-background)" />
            <circle cx="256" cy="151" r="24" fill="var(--exo-background)" />
            <rect x="178" y="80" width="54" height="30" rx="8" fill="var(--exo-surface-hover)" />
          </svg>
          {[
            ['Y', 316, 66],
            ['X', 288, 94],
            ['B', 344, 94],
            ['A', 316, 122],
          ].map(([key, x, y]) => (
            <button
              key={key}
              type="button"
              className="pad-key"
              data-pressed={pressed === key}
              style={{ left: `${(Number(x) / 420) * 100}%`, top: `${(Number(y) / 240) * 100}%` }}
              onPointerDown={() => setPressed(String(key))}
              onPointerUp={() => setPressed('')}
              onPointerLeave={() => setPressed('')}
              aria-label={`Gamepad ${key}`}
            >
              {key}
            </button>
          ))}
        </div>
        <p className="exo-muted">
          {text(
            'Synthetischer Controller · A/B/X/Y drücken oder anklicken',
            'Synthetic controller · press or click A/B/X/Y',
          )}
        </p>
      </Editable>
    );
  if (surface === 'region') {
    const empty = ['empty', 'region-selection-empty'].includes(scenario);
    const drawn = ['', 'ready', 'drawn', 'region-selection-drawn'].includes(scenario);
    const locked = ['locked', 'region-selection-locked'].includes(scenario);
    if (!empty && !drawn && !locked)
      return (
        <Notice
          title={text('Bereichsszenario nicht verfügbar', 'Region scenario unavailable')}
          tone="warning"
        />
      );
    return <RegionSelection scenario={locked ? 'locked' : empty ? 'empty' : 'drawn'} />;
  }
  if (surface === 'hud')
    return (
      <Editable
        id="hud.root"
        name="RecordingHud"
        source="app/quick/ExoSnap/Quick/OverlayRecording.qml"
        className="overlay-stage"
        container
      >
        <div className="recording-hud">
          <StatusPill tone={paused ? 'warning' : 'error'}>
            {phase === 'done' ? t('completed') : paused ? t('paused') : 'REC'}
          </StatusPill>
          <code>00:12.500</code>
          <IconButton
            icon={paused ? 'run' : 'pause'}
            label={paused ? t('resume') : t('pause')}
            onClick={() => setPaused(!paused)}
          />
          <IconButton icon="stop" label={t('stop')} onClick={() => setPhase('done')} />
        </div>
      </Editable>
    );
  if (surface === 'countdown')
    return (
      <Editable
        id="countdown.root"
        name="CountdownOverlay"
        source="app/quick/ExoSnap/Quick/OverlayCountdown.qml"
        className="overlay-stage countdown-demo"
        container
      >
        <strong>{count || 'REC'}</strong>
        <div className="exo-row">
          <Button
            onClick={() => {
              setCount(3);
              setPhase('running');
            }}
          >
            {text('Countdown starten', 'Start countdown')}
          </Button>
          <Button
            onClick={() => {
              setCount(3);
              setPhase('ready');
            }}
          >
            {t('cancel')}
          </Button>
        </div>
      </Editable>
    );
  if (surface === 'notifications')
    return (
      <Editable
        id="notifications.root"
        name="NoticeSamples"
        source="app/quick/ExoSnap/Quick/ExoNotice.qml"
        className="notifications-demo"
        container
      >
        <h2>{text('Hinweismuster', 'Notice samples')}</h2>
        <p>
          {text(
            'Gemeinsame Hinweise. Den Benachrichtigungsverlauf zeigt Windows / Notifications.',
            'Shared notices. Open Windows / Notifications for the notification history.',
          )}
        </p>
        {phase !== 'done' && (
          <Notice title={t('completed')} tone="success" onClose={() => setPhase('done')}>
            {text('Aufnahme gespeichert · 00:12.500', 'Recording saved · 00:12.500')}
          </Notice>
        )}
        <Notice title={text('Update verfügbar', 'Update available')} tone="neutral">
          {text(
            'Eine neue Version ist bereit zur Installation.',
            'A new version is ready to install.',
          )}
        </Notice>
        <Notice title={t('deviceUnavailable')} tone="warning">
          {text('Wähle ein anderes Mikrofon.', 'Choose another microphone.')}
        </Notice>
        <Button onClick={() => setPhase('ready')}>
          {text('Benachrichtigung wiederherstellen', 'Restore notification')}
        </Button>
      </Editable>
    );
  if (surface === 'recovery')
    return (
      <Editable
        id="recovery.root"
        name="RecoveryDialog"
        source="app/quick/ExoSnap/Quick/RecoveryOverlay.qml"
        className="overlay-stage"
        container
      >
        <Card
          title={
            phase === 'done'
              ? text('Aufnahme wiederhergestellt', 'Recording recovered')
              : t('recovery')
          }
          subtitle="session-001.mkv"
        >
          <p>
            {text(
              'Die letzte Aufnahme wurde unerwartet beendet. Das Original bleibt erhalten.',
              'The last recording ended unexpectedly. The original is preserved.',
            )}
          </p>
          {phase === 'running' && (
            <Progress value={progress} label={text('Wiederherstellung', 'Recovery')} />
          )}
          <div className="exo-row" style={{ marginTop: 24 }}>
            <Button onClick={() => setPhase('ready')}>{t('cancel')}</Button>
            <Button
              tone="primary"
              disabled={phase === 'running'}
              onClick={() => {
                setProgress(0);
                setPhase('running');
              }}
            >
              {phase === 'done'
                ? text('Erneut simulieren', 'Simulate again')
                : text('Wiederherstellen', 'Recover')}
            </Button>
          </div>
        </Card>
      </Editable>
    );
  return (
    <Editable
      id={`${surface}.root`}
      name={surface === 'setup' ? 'SetupMain' : 'UpdaterMain'}
      source={`apps/${surface}/quick/${surface === 'setup' ? 'Setup' : 'Updater'}Main.qml`}
      className="installer-window"
      container
    >
      <header>
        <Brand />
        <span>{surface === 'setup' ? 'Setup' : 'Updater'}</span>
        <span className="exo-spacer" />
        <IconButton
          icon="close"
          label={t('close')}
          quiet
          size="compact"
          onClick={() => setPhase('closed')}
        />
      </header>
      <div className="installer-body">
        {phase === 'closed' ? (
          <>
            <h3>{text('Fenster geschlossen', 'Window closed')}</h3>
            <Button onClick={() => setPhase('ready')}>{text('Erneut öffnen', 'Reopen')}</Button>
          </>
        ) : phase === 'ready' && surface === 'setup' ? (
          <>
            <h2>{text('ExoSnap installieren', 'Install ExoSnap')}</h2>
            <p className="exo-muted">
              {text('Aufnahme und Bearbeitung für Windows.', 'Recording and editing for Windows.')}
            </p>
            <TextField
              label={text('Installationsordner', 'Installation folder')}
              value={folder}
              onChange={setFolder}
            />
            <Checkbox
              label={text('Desktop-Verknüpfung erstellen', 'Create desktop shortcut')}
              checked={shortcut}
              onChange={setShortcut}
            />
            <div className="exo-row">
              <Badge>0.11.0</Badge>
              <span className="exo-spacer" />
              <Button
                tone="primary"
                disabled={!folder.trim()}
                onClick={() => {
                  setProgress(0);
                  setPhase('running');
                }}
              >
                {t('install')}
              </Button>
            </div>
          </>
        ) : phase === 'ready' && surface === 'updater' ? (
          <>
            <h3>{text('Download angehalten', 'Download stopped')}</h3>
            <Button tone="primary" size="compact" onClick={() => setPhase('running')}>
              {text('Fortsetzen', 'Resume')}
            </Button>
          </>
        ) : phase === 'done' ? (
          <>
            <div className="exo-row">
              <Icon name="check" size={24} />
              <h3>{text('Abgeschlossen', 'Complete')}</h3>
            </div>
            <p className="exo-muted">{text('ExoSnap ist bereit.', 'ExoSnap is ready.')}</p>
            <Button tone="primary" onClick={() => setPhase('closed')}>
              {text('Fertig', 'Done')}
            </Button>
          </>
        ) : phase === 'failed' ? (
          <>
            <Notice title={text('Download fehlgeschlagen', 'Download failed')} tone="error" />
            <Button onClick={() => setPhase('running')}>{text('Erneut versuchen', 'Retry')}</Button>
          </>
        ) : (
          <>
            <h3>
              {surface === 'updater'
                ? t('downloading')
                : text('ExoSnap wird installiert', 'Installing ExoSnap')}
            </h3>
            <Progress
              value={progress}
              label={
                surface === 'updater'
                  ? 'ExoSnap 0.11.0'
                  : text('Dateien werden vorbereitet', 'Preparing files')
              }
            />
            <div className="exo-row">
              <small className="exo-muted">{Math.round(progress * 1.2)} / 120 MB</small>
              <span className="exo-spacer" />
              <Button size="compact" onClick={() => setPhase('ready')}>
                {t('cancel')}
              </Button>
            </div>
          </>
        )}
      </div>
    </Editable>
  );
}
