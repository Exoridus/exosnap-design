import { useEffect, useId, useRef, type ReactNode } from 'react';

function tabStops(root: HTMLElement | null) {
  return root
    ? Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]',
        ),
      ).filter((item) => !item.closest('[hidden]'))
    : [];
}

export function AuxiliaryPopup({
  title,
  children,
  actions,
  onClose,
  preferredFocus,
  className = '',
}: {
  title: string;
  children?: ReactNode;
  actions: ReactNode;
  onClose: () => void;
  preferredFocus?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    (preferredFocus
      ? ref.current?.querySelector<HTMLElement>(preferredFocus)
      : tabStops(ref.current)[0]
    )?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, [preferredFocus]);
  return (
    <div className="aux-popup-scrim">
      <div
        ref={ref}
        className={`aux-popup ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            onClose();
          }
          if (event.key !== 'Tab') return;
          const stops = tabStops(ref.current),
            first = stops[0],
            last = stops.at(-1);
          if (!stops.length) {
            event.preventDefault();
            ref.current?.focus();
          } else if (
            event.shiftKey &&
            (document.activeElement === first || document.activeElement === ref.current)
          ) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
      >
        <h2 id={id}>{title}</h2>
        {children && (
          <div className="aux-popup-body exo-scroll" tabIndex={0}>
            {children}
          </div>
        )}
        <footer>{actions}</footer>
      </div>
    </div>
  );
}
