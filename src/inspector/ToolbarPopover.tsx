import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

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
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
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
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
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
