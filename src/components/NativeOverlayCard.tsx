import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './index';
import './native-overlay-card.css';

/** ExoOverlayCard.qml: neutral initial focus, scrolling body, persistent decision and actions. */
export function NativeOverlayCard({
  title,
  subtitle = '',
  hint = '',
  severity = 'none',
  children,
  persistent,
  actions,
  onDismiss,
  dismissible = true,
  contentTopInset = 0,
}: {
  title: string;
  subtitle?: string;
  hint?: string;
  severity?: 'none' | 'info' | 'warning' | 'error';
  children: ReactNode;
  persistent?: ReactNode;
  actions: ReactNode;
  onDismiss: () => void;
  dismissible?: boolean;
  contentTopInset?: number;
}) {
  const ref = useRef<HTMLDivElement>(null),
    titleId = useId(),
    hintId = useId();
  const [shellHost, setShellHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    setShellHost(ref.current?.closest<HTMLElement>('.app-shell') ?? null);
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <>
      {shellHost &&
        createPortal(
          <div
            className="native-shell-modal-scrim"
            onPointerDown={() => {
              if (dismissible) onDismiss();
            }}
          />,
          shellHost,
        )}
      <div
        className="native-overlay-scrim"
        data-shell-host={shellHost ? true : undefined}
        style={{ paddingTop: contentTopInset }}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget && dismissible) onDismiss();
        }}
      >
        <div
          className="native-overlay-card"
          data-severity={severity}
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={hint ? hintId : undefined}
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.defaultPrevented) return;
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              if (dismissible) onDismiss();
            }
            if (event.key !== 'Tab') return;
            const items = Array.from(
              ref.current?.querySelectorAll<HTMLElement>(
                'button:not(:disabled), input:not(:disabled), a[href], summary, [tabindex="0"]',
              ) ?? [],
            ).filter((item) => !item.closest('[hidden]'));
            const first = items[0],
              last = items.at(-1),
              head = document.activeElement === ref.current;
            if (!items.length) {
              event.preventDefault();
              ref.current?.focus();
            } else if (event.shiftKey && (head || document.activeElement === first)) {
              event.preventDefault();
              last?.focus();
            } else if (!event.shiftKey && (head || document.activeElement === last)) {
              event.preventDefault();
              first?.focus();
            }
          }}
        >
          <header className="native-overlay-heading">
            {severity !== 'none' && (
              <div className="native-overlay-hero">
                <Icon
                  name={
                    severity === 'error' ? 'close' : severity === 'warning' ? 'warning' : 'info'
                  }
                  size={22}
                />
              </div>
            )}
            <div>
              {subtitle && <p className="native-overlay-eyebrow">{subtitle}</p>}
              <h2 id={titleId}>{title}</h2>
              {hint && (
                <p className="native-overlay-hint" id={hintId}>
                  {hint}
                </p>
              )}
            </div>
          </header>
          <div className="native-overlay-body exo-scroll" tabIndex={0} aria-label={title}>
            {children}
          </div>
          {persistent && <div className="native-overlay-persistent">{persistent}</div>}
          <footer className="native-overlay-actions">{actions}</footer>
        </div>
      </div>
    </>
  );
}
