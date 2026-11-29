import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Button, type ButtonProps } from './index';
import { NativePopup } from './NativePopup';
import { useText } from '../locales';
import './native-recorder-controls.css';

export type CountdownDelay = 0 | 3 | 5 | 10;
export interface RecordSplitButtonProps {
  canStart: boolean;
  countdownActive?: boolean;
  preparing?: boolean;
  finalizing?: boolean;
  savingProgress?: number;
  compact?: boolean;
  onStart: (delaySeconds: CountdownDelay) => void;
  onCancelCountdown: () => void;
  onCountdownChange?: (delaySeconds: CountdownDelay) => void;
  renderMain?: (button: ReactElement<ButtonProps>) => ReactNode;
  accessibleLabel?: string;
}
/** Released RecordSplitButton.qml: the main face starts now; the chevron chooses 3/5/10 s. */
export function RecordSplitButton({
  canStart,
  countdownActive = false,
  preparing = false,
  finalizing = false,
  savingProgress = -1,
  compact = false,
  onStart,
  onCancelCountdown,
  onCountdownChange,
  renderMain,
  accessibleLabel,
}: RecordSplitButtonProps) {
  const text = useText();
  const [open, setOpen] = useState(false);
  const chevron = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const busy = preparing || finalizing;
  const mainEnabled = countdownActive || canStart;
  const chevronEnabled = !countdownActive && !busy && canStart;
  const clearHover = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = undefined;
  };
  useEffect(() => {
    if (!chevronEnabled) {
      clearHover();
      setOpen(false);
    }
  }, [chevronEnabled]);
  useEffect(() => clearHover, []);
  const startAfter = (delay: CountdownDelay) => {
    setOpen(false);
    onCountdownChange?.(delay);
    onStart(delay);
  };
  const finalizingText = `${text('Wird abgeschlossen…', 'Finalizing…')}${Number.isFinite(savingProgress) && savingProgress >= 0 ? ` ${Math.round(savingProgress * 100)}%` : ''}`;
  const label = countdownActive
    ? text('Abbrechen', 'Cancel')
    : preparing
      ? text('Wird vorbereitet…', 'Preparing…')
      : finalizing
        ? finalizingText
        : text('Aufnehmen', 'Record');
  const main = (
    <Button
      tone="primary"
      size={compact ? 'normal' : 'large'}
      className="exo-record-main-face"
      disabled={!mainEnabled}
      icon={countdownActive && !busy ? 'close' : undefined}
      aria-label={
        accessibleLabel ??
        (countdownActive
          ? text('Countdown abbrechen', 'Cancel countdown')
          : preparing
            ? text('Aufnahme wird vorbereitet', 'Preparing recording')
            : finalizing
              ? text('Aufnahme wird abgeschlossen', 'Finalizing recording')
              : text('Aufnahme starten', 'Start recording'))
      }
      onClick={() => {
        if (countdownActive) onCancelCountdown();
        else if (canStart) startAfter(0);
      }}
    >
      {label}
    </Button>
  );
  return (
    <div
      ref={group}
      className="exo-record-split-button"
      data-compact={compact || undefined}
      data-unavailable={(!mainEnabled && !busy) || undefined}
      data-busy={busy || undefined}
      data-native-source="app/quick/ExoSnap/Quick/RecordSplitButton.qml"
    >
      {renderMain ? renderMain(main) : main}
      {(mainEnabled || chevronEnabled) && (
        <span className="exo-record-split-divider" aria-hidden="true" />
      )}
      <button
        type="button"
        ref={chevron}
        className="exo-record-countdown-face"
        disabled={!chevronEnabled}
        aria-label={text('Mit Countdown starten', 'Start with a countdown')}
        title={text('Mit Countdown starten', 'Start with a countdown')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onPointerEnter={() => {
          if (chevronEnabled && !open) hoverTimer.current = setTimeout(() => setOpen(true), 250);
        }}
        onPointerLeave={clearHover}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="exo-chevron" data-open={open || undefined} />
      </button>
      <NativePopup
        open={open}
        label={text('Countdown', 'Countdown')}
        anchor={group.current}
        placement="above-end"
        returnFocus={chevron.current}
        onClose={() => setOpen(false)}
      >
        {([3, 5, 10] as const).map((seconds) => (
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            key={seconds}
            onClick={() => {
              if (chevronEnabled) startAfter(seconds);
            }}
          >
            {seconds} {text('Sekunden', 'seconds')}
          </button>
        ))}
      </NativePopup>
    </div>
  );
}
