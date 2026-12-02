import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, SearchField, Select } from '../components';
import { Editable } from '../inspector/Editable';
import { useT, useText } from '../locales';
import './auxiliary.css';
import {
  DiagnosticsWorkspace,
  type DiagnosticsWorkspaceProps,
} from './diagnostics/DiagnosticsWorkspace';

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
// QuickApplication.cpp::applyDiagnosticsVisualScenarios at the released baseline.
// The long fixture deliberately contains a placeholder path, never machine data.
const emptyLogRecords: readonly LogRecord[] = [];
const longLogRecords: readonly LogRecord[] = [
  {
    time: '14:22:31.123',
    level: 'warning',
    area: 'CaptureTargetDiscovery',
    message:
      'Output folder validation returned a long recoverable warning with enough detail ' +
      'to wrap across the log surface while remaining selectable and copyable: ' +
      '<output folder>/Very/Long/Path/That/Still/Needs/To/Be/Readable',
  },
];
export function Logs({
  scenario = 'default',
  records = scenario === 'empty'
    ? emptyLogRecords
    : scenario === 'long-message'
      ? longLogRecords
      : logRecords,
  initialQuery = '',
}: {
  scenario?: string;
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
          options={[
            { value: 'all', label: t('all') },
            ...Array.from(new Set(records.map((record) => record.area))),
          ]}
          onChange={setArea}
        />
        <Button
          icon="copy"
          disabled={!rows.length}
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
export function Diagnostics(props: Omit<DiagnosticsWorkspaceProps, 'renderLogs' | 'baseLogs'>) {
  return (
    <DiagnosticsWorkspace
      {...props}
      baseLogs={logRecords}
      renderLogs={(query, entries) => (
        <Logs records={[...logRecords, ...entries]} initialQuery={query} />
      )}
    />
  );
}
export { About } from './About';
export { Auxiliary } from './auxiliary/AuxiliarySurface';
export type { AuxiliarySurface } from './auxiliary/AuxiliarySurface';
