import { useId, type MouseEventHandler } from 'react';
import { Icon } from './index';
import { RecordControlFrame } from './RecordControlFrame';

export interface RecordSourceToggleProps {
  shortLabel: string;
  accessibleLabel: string;
  glyph?: string;
  available?: boolean;
  unavailableReason?: string;
  checkedState?: boolean;
  errorState?: boolean;
  meterLevel?: number;
  compact?: boolean;
  onClick: () => void;
  onContextMenu?: MouseEventHandler<HTMLButtonElement>;
}
/** RecordSourceToggle.qml: caller-owned source state with a fixed-zone live meter. */
export function RecordSourceToggle({
  shortLabel,
  accessibleLabel,
  glyph,
  available = true,
  unavailableReason = '',
  checkedState = false,
  errorState = false,
  meterLevel = 0,
  compact = false,
  onClick,
  onContextMenu,
}: RecordSourceToggleProps) {
  const clip = useId();
  const level = Math.max(0, Math.min(1, Number.isFinite(meterLevel) ? meterLevel : 0));
  const size = compact ? 36 : 44;
  const bands = [
    {
      name: 'normal',
      from: 0,
      to: 0.72,
      color: checkedState ? 'var(--exo-accent)' : 'var(--exo-text-dim)',
    },
    { name: 'caution', from: 0.72, to: 0.9, color: 'var(--exo-warning)' },
    { name: 'alarm', from: 0.9, to: 1, color: 'var(--exo-error)' },
  ];
  return (
    <RecordControlFrame
      label={accessibleLabel}
      reason={unavailableReason}
      available={available}
      compact={compact}
      active={checkedState}
      error={errorState}
      className="exo-record-source-toggle"
    >
      {(descriptionId) => (
        <button
          type="button"
          role="checkbox"
          className="exo-record-dock-control"
          aria-label={accessibleLabel}
          aria-checked={checkedState}
          aria-describedby={descriptionId}
          disabled={!available}
          onClick={() => {
            if (available) onClick();
          }}
          onContextMenu={onContextMenu}
          data-native-source="app/quick/ExoSnap/Quick/RecordSourceToggle.qml"
        >
          {level > 0 && (
            <svg
              viewBox="0 0 100 100"
              className="exo-record-source-meter"
              aria-hidden="true"
              data-meter-level={level}
            >
              <defs>
                <clipPath id={clip}>
                  <circle cx="50" cy="50" r={50 - 100 / size} />
                </clipPath>
              </defs>
              <g clipPath={`url(#${clip})`}>
                {bands
                  .filter((band) => level > band.from)
                  .map((band) => (
                    <rect
                      key={band.name}
                      data-meter-band={band.name}
                      x="0"
                      y={(1 - Math.min(level, band.to)) * 100}
                      width="100"
                      height={(Math.min(level, band.to) - band.from) * 100}
                      fill={band.color}
                      fillOpacity="0.38"
                    />
                  ))}
              </g>
            </svg>
          )}
          {glyph ? (
            <Icon name={glyph} size={18} />
          ) : (
            <span className="exo-record-source-label">{shortLabel}</span>
          )}
        </button>
      )}
    </RecordControlFrame>
  );
}
