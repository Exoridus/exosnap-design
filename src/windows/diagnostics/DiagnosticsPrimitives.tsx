import { useId, useState, type ReactNode } from 'react';
import { Icon } from '../../components';
import { useText } from '../../locales';
import type { DiagnosticTile, DiagnosticTone } from './fixtures';

export function DiagnosticsSectionHeader({ title, meta }: { title: string; meta?: string }) {
  return (
    <header className="diag-section-heading">
      <h2>{title}</h2>
      <i />
      {meta && <span>{meta}</span>}
    </header>
  );
}

export function DiagnosticsVerdict({
  state,
  title,
  detail,
  paused = false,
}: {
  state: DiagnosticTone;
  title: string;
  detail: string;
  paused?: boolean;
}) {
  const text = useText();
  return (
    <section
      className="diag-verdict"
      data-tone={state}
      aria-label={text('Diagnose-Ergebnis', 'Diagnostics verdict')}
    >
      <span className="diag-verdict-glyph">
        <Icon
          name={
            state === 'critical'
              ? 'close'
              : state === 'warn'
                ? 'warning'
                : state === 'ok'
                  ? 'check'
                  : 'info'
          }
          size={20}
        />
      </span>
      <div>
        <h1>{title}</h1>
        <p>{detail}</p>
      </div>
      <small>
        {paused
          ? text(
              'Pausiert · letzter Beispiel-Snapshot eingefroren',
              'Paused · last fixture snapshot frozen',
            )
          : text(
              'Synthetisches Beispiel · keine Live-Messungen',
              'Synthetic fixture · no live measurements',
            )}
      </small>
    </section>
  );
}

export function DiagnosticsStatusTile({ tile }: { tile: DiagnosticTile }) {
  const text = useText();
  const rank = (tone?: DiagnosticTone) => (tone === 'critical' ? 2 : tone === 'warn' ? 1 : 0);
  const severity = Math.max(rank(tile.tone), rank(tile.valueTone), rank(tile.subTone));
  const tinted =
    tile.subTinted && tile.sub?.includes(tile.subTinted)
      ? tile.sub.split(tile.subTinted)
      : undefined;
  return (
    <article
      className="diag-status-tile"
      data-diagnostic-tile={tile.id}
      data-tone={tile.tone ?? 'neutral'}
      aria-label={`${severity === 2 ? `${text('Blockiert', 'Blocked')}. ` : severity === 1 ? `${text('Vorsicht', 'Caution')}. ` : ''}${tile.title}: ${tile.value}`}
    >
      <header>
        <span title={tile.title}>{tile.title}</span>
        {severity > 0 && (
          <span className="diag-tile-severity" data-tone={severity === 2 ? 'critical' : 'warn'}>
            <Icon name={severity === 2 ? 'close' : 'warning'} size={14} />
          </span>
        )}
      </header>
      <strong data-tone={tile.valueTone ?? 'neutral'}>{tile.value}</strong>
      {tile.sub && (
        <p>
          {tinted ? (
            <>
              {tinted[0]}
              <span data-tone={tile.subTone}>{tile.subTinted}</span>
              {tinted.slice(1).join(tile.subTinted)}
            </>
          ) : (
            tile.sub
          )}
        </p>
      )}
      {tile.detail && <p>{tile.detail}</p>}
      {tile.chips && (
        <div className="diag-codec-tags">
          {tile.chips.map((chip) => (
            <span key={chip} data-selected={chip === 'AV1'}>
              {chip}
            </span>
          ))}
        </div>
      )}
      {tile.usage !== undefined && (
        <div
          className="diag-usage"
          role="meter"
          aria-label={text('Datenträgerbelegung im Beispiel', 'Fixture disk usage')}
          aria-valuenow={tile.usage}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <i style={{ width: `${tile.usage}%` }} />
        </div>
      )}
    </article>
  );
}

export function DiagnosticsReferenceRow({
  title,
  summary,
  trailing,
  initialOpen = false,
  children,
  onOpen,
}: {
  title: string;
  summary: string;
  trailing?: ReactNode;
  initialOpen?: boolean;
  children: ReactNode;
  onOpen?: () => void;
}) {
  const [expanded, setExpanded] = useState(initialOpen);
  const id = useId();
  return (
    <section className="diag-reference-row" data-expanded={expanded}>
      <header>
        <button
          type="button"
          aria-label={title}
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => {
            setExpanded(!expanded);
            if (!expanded) onOpen?.();
          }}
        >
          <i className="diag-disclosure-chevron" aria-hidden="true" />
          <span>{title}</span>
          <small>{summary}</small>
        </button>
        {trailing}
      </header>
      <div id={id} className="diag-reference-body" hidden={!expanded}>
        {children}
      </div>
    </section>
  );
}

export interface DiagnosticsSelfTestResult {
  title: string;
  status: string;
  detail: string;
  tone: 'pass' | 'notice' | 'blocker';
  notRun: boolean;
}
export function DiagnosticsSelfTestRow({ result }: { result: DiagnosticsSelfTestResult }) {
  return (
    <div
      className="diag-self-test-row"
      aria-label={`${result.title}: ${result.status}`}
      data-not-run={result.notRun}
      data-tone={
        result.notRun
          ? 'neutral'
          : result.tone === 'pass'
            ? 'ok'
            : result.tone === 'notice'
              ? 'warn'
              : 'critical'
      }
    >
      <span>
        {result.notRun ? (
          '—'
        ) : (
          <Icon
            name={result.tone === 'pass' ? 'check' : result.tone === 'notice' ? 'warning' : 'close'}
            size={13}
          />
        )}
      </span>
      <strong>{result.title}</strong>
      <code>{result.status}</code>
      <small>{result.detail}</small>
    </div>
  );
}

export function DiagnosticsPipeline({ paused }: { paused: boolean }) {
  const text = useText();
  const stages = [
    { id: 'capture', title: 'Source capture', value: '59.7 / 60.0 fps', lane: 'CPU' },
    { id: 'queue', title: text('Mux-Warteschlange', 'Mux queue'), value: '0', lane: '—' },
    { id: 'compositor', title: 'Compositor', value: '0.6 ms', lane: 'GPU' },
    { id: 'encoder', title: 'Encoder', value: '2.9 ms', lane: 'GPU (NVENC)' },
    { id: 'muxer', title: 'Muxer', value: '—', lane: 'CPU' },
    { id: 'disk', title: text('Datenträger', 'Disk'), value: '0.3 ms', lane: 'CPU' },
  ];
  const title = paused
    ? text('Pausierte Pipeline', 'Paused pipeline')
    : text('Live-Pipeline', 'Live pipeline');
  return (
    <section className="diag-pipeline-section" aria-label={title}>
      <DiagnosticsSectionHeader
        title={title}
        meta={
          paused
            ? text('letzter Zustand eingefroren', 'last snapshot frozen')
            : text('festes Beispiel einer laufenden Aufnahme', 'fixed recording example')
        }
      />
      <div className="diag-pipeline">
        {stages.map((stage) => (
          <div
            key={stage.id}
            className="diag-pipeline-stage"
            data-pipeline-stage={stage.id}
            aria-label={`${stage.title}: ${stage.value}`}
            title={
              stage.value === '—'
                ? text('Nicht gemessen', 'Not measured')
                : text('Fester Beispielwert', 'Fixed fixture value')
            }
          >
            <header>
              <i />
              {stage.title}
            </header>
            <strong>{stage.value}</strong>
            <small>{stage.lane}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
