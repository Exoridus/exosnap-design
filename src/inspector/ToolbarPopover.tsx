import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

/** A compact disclosure, shared by the standalone studio and Storybook. */
export function ToolbarPopover({
  label,
  caption = label,
  children,
  closeOnAction = false,
}: {
  label: string;
  caption?: string;
  children: ReactNode;
  closeOnAction?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef<'first' | 'last' | null>(null);
  const id = useId();
  const focusable = useCallback(
    () =>
      [
        ...(panel.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]',
        ) ?? []),
      ].filter((element) => !element.closest('[hidden]')),
    [],
  );
  useLayoutEffect(() => {
    const element = panel.current;
    if (!open || !element) return;
    const place = () => {
      // Measure the CSS anchor afresh so resize corrections never accumulate.
      element.style.transform = '';
      const bounds = element.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
      const left = Math.max(8, Math.min(bounds.left, viewportWidth - bounds.width - 8));
      const offset = left - bounds.left;
      if (offset) element.style.transform = `translateX(${offset}px)`;
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    observer?.observe(element);
    const toolbar = root.current?.closest('.studio-editor-toolbar') ?? root.current;
    if (toolbar) observer?.observe(toolbar);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer?.disconnect();
      element.style.transform = '';
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    if (focusOnOpen.current) {
      const items = focusable();
      (focusOnOpen.current === 'last' ? items.at(-1) : items[0])?.focus();
      focusOnOpen.current = null;
    }
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open, focusable]);
  return (
    <div
      className="studio-toolbar-popover"
      ref={root}
      onBlur={(event) => {
        if (event.relatedTarget instanceof Node && !root.current?.contains(event.relatedTarget))
          setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        } else if (
          event.target === trigger.current &&
          ['ArrowDown', 'ArrowUp'].includes(event.key)
        ) {
          event.preventDefault();
          if (open) {
            const items = focusable();
            (event.key === 'ArrowUp' ? items.at(-1) : items[0])?.focus();
          } else {
            focusOnOpen.current = event.key === 'ArrowUp' ? 'last' : 'first';
            setOpen(true);
          }
        } else if (
          open &&
          closeOnAction &&
          event.target instanceof HTMLButtonElement &&
          ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)
        ) {
          const items = focusable();
          if (!items.length) return;
          event.preventDefault();
          const index = items.indexOf(event.target);
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? items.length - 1
                : (index + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
          items[next]?.focus();
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="studio-popover-trigger"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {caption} <span aria-hidden="true">⌄</span>
      </button>
      <div
        id={id}
        ref={panel}
        className="studio-popover-panel"
        role="group"
        aria-label={label}
        hidden={!open}
        onClick={(event) => {
          if (closeOnAction && (event.target as HTMLElement).closest('button:not(:disabled)')) {
            setOpen(false);
            trigger.current?.focus();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
