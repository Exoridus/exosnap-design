import type { CSSProperties, MouseEventHandler } from 'react';
import { Icon } from './index';
import { RecordControlFrame } from './RecordControlFrame';

export interface RecordActionButtonProps {
  accessibleLabel: string;
  text?: string;
  glyph?: string;
  available?: boolean;
  unavailableReason?: string;
  round?: boolean;
  emphasised?: boolean;
  emphasisColor?: string;
  emphasisTextColor?: string;
  emphasisOutlined?: boolean;
  compact?: boolean;
  onClick: () => void;
  onContextMenu?: MouseEventHandler<HTMLButtonElement>;
}
/** RecordActionButton.qml: round secondary actions and a stable-width recommended action. */
export function RecordActionButton({
  accessibleLabel,
  text = '',
  glyph,
  available = true,
  unavailableReason = '',
  round = true,
  emphasised = false,
  emphasisColor = 'var(--exo-accent)',
  emphasisTextColor = 'var(--exo-accent-ink)',
  emphasisOutlined = false,
  compact = false,
  onClick,
  onContextMenu,
}: RecordActionButtonProps) {
  const style = {
    '--record-emphasis': emphasisColor,
    '--record-emphasis-ink': emphasisTextColor,
  } as CSSProperties;
  return (
    <RecordControlFrame
      label={accessibleLabel}
      reason={unavailableReason}
      available={available}
      compact={compact}
      className="exo-record-action-button"
      style={style}
    >
      {(descriptionId) => (
        <button
          type="button"
          className="exo-record-dock-control exo-record-action-control"
          aria-label={accessibleLabel}
          aria-describedby={descriptionId}
          disabled={!available}
          data-round={round}
          data-emphasised={emphasised || undefined}
          data-outlined={emphasisOutlined || undefined}
          onClick={() => {
            if (available) onClick();
          }}
          onContextMenu={onContextMenu}
          data-native-source="app/quick/ExoSnap/Quick/RecordActionButton.qml"
        >
          {glyph ? <Icon name={glyph} size={18} /> : <span>{text}</span>}
        </button>
      )}
    </RecordControlFrame>
  );
}
