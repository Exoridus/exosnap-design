import { useId, useState, type CSSProperties } from 'react';
import { Badge, Button, Icon } from './index';
import { useText } from '../locales';
import './ledger-card.css';

export interface LedgerOccurrence {
  startMs: number;
  text: string;
  endMs?: number;
  worstText?: string;
}
export interface LedgerCardProps {
  entryId: string;
  title: string;
  summary: string;
  active: boolean;
  count: number;
  firstSeenText: string;
  lastSeenText: string;
  worstText: string;
  budgetText: string;
  totalActiveText: string;
  logExcerpt?: string;
  compensation?: string;
  fixId?: string;
  fixLabel?: string;
  occurrences?: readonly LedgerOccurrence[];
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  onShowInLog?: (entryId: string) => void;
  onOpenAt?: (startMs: number) => void;
  onAssistedFix?: (fixId: string) => void;
  style?: CSSProperties;
  className?: string;
}

/** Native ExoLedgerCard: the caller formats measurements and owns their meaning. */
export function LedgerCard({
  entryId,
  title,
  summary,
  active,
  count,
  firstSeenText,
  lastSeenText,
  worstText,
  budgetText,
  totalActiveText,
  logExcerpt = '',
  compensation = '',
  fixId = '',
  fixLabel = '',
  occurrences = [],
  expanded: controlledExpanded,
  defaultExpanded = false,
  onExpandedChange,
  onShowInLog,
  onOpenAt,
  onAssistedFix,
  style,
  className = '',
}: LedgerCardProps) {
  const text = useText(),
    id = useId();
  const [localExpanded, setLocalExpanded] = useState(defaultExpanded);
  const [logExpanded, setLogExpanded] = useState(false);
  const expanded = controlledExpanded ?? localExpanded;
  const fragments = [`${count}× ${text('beobachtet', 'observed')}`];
  if (firstSeenText) fragments.push(text(`erste ${firstSeenText}`, `first ${firstSeenText}`));
  if (active)
    fragments.push(text(`aktiv seit ${totalActiveText}`, `active for ${totalActiveText}`));
  else if (lastSeenText) fragments.push(text(`letzte ${lastSeenText}`, `last ${lastSeenText}`));
  if (worstText)
    fragments.push(
      text(`schlechtester Wert ${worstText} / ${budgetText}`, `worst ${worstText} / ${budgetText}`),
    );
  const ledgerLine = fragments.join(' · ');
  const toggle = () => {
    if (controlledExpanded === undefined) setLocalExpanded(!expanded);
    onExpandedChange?.(!expanded);
  };
  return (
    <article
      className={`exo-ledger-card ${className}`}
      data-ledger-id={entryId}
      data-active={active}
      data-expanded={expanded}
      style={style}
    >
      <button
        type="button"
        className="exo-ledger-header"
        aria-label={`${text('Warnung', 'Warning')}. ${title}`}
        aria-describedby={`${id}-line`}
        aria-expanded={expanded}
        aria-controls={expanded ? `${id}-evidence` : undefined}
        onClick={toggle}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault();
          if (event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            if (!event.repeat) toggle();
          }
        }}
      >
        <Icon name="warning" size={14} className="exo-ledger-warning" />
        <strong className="exo-ledger-title">{title}</strong>
        {!expanded && (
          <span id={`${id}-line`} className="exo-ledger-line exo-ledger-preview">
            {ledgerLine}
          </span>
        )}
        {active && <Badge tone="warning">{text('jetzt', 'now')}</Badge>}
        {!active && !expanded && <Badge tone="success">{text('ruhig', 'quiet')}</Badge>}
        <span className="exo-ledger-id">
          <Badge>{entryId}</Badge>
        </span>
      </button>
      {expanded && (
        <div
          id={`${id}-evidence`}
          className="exo-ledger-evidence"
          role="region"
          aria-label={text(`Belege zu ${title}`, `${title} evidence`)}
        >
          <p id={`${id}-line`} className="exo-ledger-line">
            {ledgerLine}
          </p>
          {summary && <p className="exo-ledger-summary">{summary}</p>}
          {occurrences.length > 0 && (
            <div className="exo-ledger-occurrences">
              {occurrences.map((occurrence, index) => (
                <button
                  type="button"
                  className="exo-ledger-link exo-ledger-occurrence"
                  key={`${occurrence.startMs}-${index}`}
                  onClick={() => onOpenAt?.(occurrence.startMs)}
                >
                  {occurrence.text}
                </button>
              ))}
            </div>
          )}
          {logExcerpt && (
            <div className="exo-ledger-log-actions">
              <button
                type="button"
                className="exo-ledger-log-toggle"
                aria-expanded={logExpanded}
                aria-controls={logExpanded ? `${id}-log` : undefined}
                onClick={() => setLogExpanded(!logExpanded)}
              >
                <svg
                  viewBox="0 0 12 12"
                  width="10"
                  height="10"
                  aria-hidden="true"
                  style={{ transform: `rotate(${logExpanded ? 0 : -90}deg)` }}
                >
                  <path
                    d="M2.52 4.92 6 7.44 9.48 4.92"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {text('Log-Auszug', 'Log excerpt')}
              </button>
              <button
                type="button"
                className="exo-ledger-link"
                onClick={() => {
                  if (entryId) onShowInLog?.(entryId);
                }}
              >
                {text('Im Log anzeigen', 'Show in log')} <Icon name="arrow-right" size={14} />
              </button>
            </div>
          )}
          {compensation && (
            <p className="exo-ledger-compensation">
              {text('Kompensation', 'Compensation')}: {compensation}
            </p>
          )}
          {fixId && fixLabel.trim() && (
            <div className="exo-ledger-fix">
              <Button onClick={() => onAssistedFix?.(fixId)}>{fixLabel}</Button>
            </div>
          )}
          {logExcerpt && logExpanded && (
            <pre id={`${id}-log`} className="exo-ledger-log">
              {logExcerpt}
            </pre>
          )}
        </div>
      )}
    </article>
  );
}
