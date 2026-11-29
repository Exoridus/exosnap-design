import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import './record-dock-controls.css';

/** The enabled hover scope around a genuinely disabled transport control. */
export function RecordControlFrame({
  label,
  reason = '',
  available,
  compact,
  className,
  style,
  active,
  error,
  children,
}: {
  label: string;
  reason?: string;
  available: boolean;
  compact: boolean;
  className: string;
  style?: CSSProperties;
  active?: boolean;
  error?: boolean;
  children: (descriptionId: string | undefined) => ReactNode;
}) {
  const id = useId();
  const scope = useRef<HTMLSpanElement>(null);
  const tooltipElement = useRef<HTMLSpanElement>(null);
  const [tooltip, setTooltip] = useState(false);
  const [tooltipOffset, setTooltipOffset] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clear = () => {
    if (timer.current !== undefined) clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => clear, []);
  useLayoutEffect(() => {
    if (!tooltip) {
      setTooltipOffset(0);
      return;
    }
    const place = () => {
      const anchor = scope.current,
        tip = tooltipElement.current;
      if (!anchor || !tip) return;
      const viewport = anchor.closest<HTMLElement>('[data-testid="desktop-viewport"]');
      const bounds = viewport?.getBoundingClientRect();
      const anchorBounds = anchor.getBoundingClientRect();
      const scale =
        anchor.offsetWidth && anchorBounds.width ? anchorBounds.width / anchor.offsetWidth : 1;
      const desired = anchorBounds.left + anchorBounds.width / 2 - (tip.offsetWidth * scale) / 2;
      const left = Math.max(4, bounds?.left ?? 4),
        right = Math.min(window.innerWidth - 4, bounds?.right ?? window.innerWidth - 4);
      const clamped = Math.max(left, Math.min(desired, right - tip.offsetWidth * scale));
      setTooltipOffset((clamped - desired) / scale);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [tooltip, label, reason, compact]);
  const close = () => {
    clear();
    setTooltip(false);
  };
  return (
    <span
      ref={scope}
      className={`exo-record-control-scope ${className}`}
      style={style}
      data-available={available}
      data-compact={compact || undefined}
      data-active={active || undefined}
      data-error={error || undefined}
      onPointerEnter={() => {
        clear();
        timer.current = setTimeout(() => setTooltip(true), 400);
      }}
      onPointerLeave={close}
      onBlurCapture={close}
      onKeyDownCapture={(event) => {
        if (tooltip && event.key === 'Escape') {
          event.stopPropagation();
          close();
        }
      }}
    >
      {children(!available && reason ? id : undefined)}
      {!available && reason && (
        <span id={id} hidden>
          {reason}
        </span>
      )}
      {tooltip && (
        <span
          ref={tooltipElement}
          role="tooltip"
          className="exo-record-control-tooltip"
          style={{ marginLeft: tooltipOffset }}
        >
          {label}
          {reason ? `\n${reason}` : ''}
        </span>
      )}
    </span>
  );
}
