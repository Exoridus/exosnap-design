import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useText } from '../locales';
import { ThemeProvider, useTheme } from '../tokens/theme';
import { isWorkspaceControl } from '../inspector/context';
import { Brand } from './Brand';
import { NumberField } from './NumberField';
export { Brand };
export { NumberField };
export type { NumberFieldProps } from './NumberField';
export type { BrandState } from './Brand';

export function assetUrl(path: string) {
  return new URL(`./${path.replace(/^\//, '')}`, window.location.href.split('?')[0]).href;
}
export function Icon({
  name,
  size = 18,
  className = '',
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`exo-icon ${className}`}
      style={{
        width: size,
        height: size,
        maskImage: `url("${assetUrl(`assets/icons/exoglyph/${name}.svg`)}")`,
      }}
    />
  );
}
export type VisualState = 'default' | 'hover' | 'pressed' | 'focused' | 'loading';
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'neutral' | 'primary' | 'destructive';
  size?: 'compact' | 'normal' | 'large';
  selected?: boolean;
  quiet?: boolean;
  pill?: boolean;
  icon?: string;
  state?: VisualState;
}
export function Button({
  children,
  tone = 'neutral',
  size,
  selected,
  quiet,
  pill,
  icon,
  state,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={`exo-button ${className}`}
      data-tone={tone}
      data-size={size ?? (tone === 'primary' ? 'large' : 'normal')}
      data-selected={selected || undefined}
      data-quiet={quiet || undefined}
      data-pill={pill || undefined}
      data-state={state}
      aria-pressed={selected === undefined ? undefined : selected}
      aria-busy={state === 'loading' || undefined}
    >
      {state === 'loading' ? (
        <span className="exo-spinner" />
      ) : icon ? (
        <Icon name={icon} size={16} />
      ) : null}
      {children}
    </button>
  );
}
export function IconButton({
  icon,
  label,
  ...props
}: Omit<ButtonProps, 'children' | 'icon'> & { icon: string; label: string }) {
  return (
    <Button
      {...props}
      className={`exo-icon-button ${props.className || ''}`}
      aria-label={label}
      title={label}
    >
      <Icon name={icon} size={17} />
    </Button>
  );
}
export function TextField({
  label,
  value,
  onChange,
  placeholder,
  disabled,
  type = 'text',
  error,
  className = '',
  style,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
  type?: string;
  error?: string;
  className?: string;
  /** Visual styles for the semantic input; the label keeps its own layout. */
  style?: CSSProperties;
}) {
  const id = useId();
  return (
    <label className={`exo-field ${className}`}>
      {label && <span>{label}</span>}
      <input
        id={id}
        style={style}
        value={value}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label || placeholder || 'Text'}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <small id={`${id}-error`} className="exo-field-error">
          {error}
        </small>
      )}
    </label>
  );
}
export function SearchField(props: Parameters<typeof TextField>[0]) {
  const root = useRef<HTMLDivElement>(null);
  const text = useText();
  return (
    <div className="exo-search" ref={root}>
      <Icon name="search" size={16} />
      <TextField {...props} type="search" />
      {props.value && (
        <button
          type="button"
          className="exo-search-clear"
          aria-label={text('Suche löschen', 'Clear search')}
          disabled={props.disabled}
          onClick={() => {
            props.onChange('');
            root.current?.querySelector('input')?.focus();
          }}
        >
          <Icon name="close" size={12} />
        </button>
      )}
    </div>
  );
}
export function Select({
  label,
  value,
  options,
  onChange,
  disabled,
  style,
}: {
  label?: string;
  value: string;
  options: (string | { value: string; label: string })[];
  onChange: (v: string) => void;
  disabled?: boolean;
  style?: CSSProperties;
}) {
  return (
    <label className="exo-field exo-select">
      {label && <span>{label}</span>}
      <span className="exo-select-wrap">
        <select
          aria-label={label || 'Select'}
          style={style}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        >
          {options.map((o) => {
            const item = typeof o === 'string' ? { value: o, label: o } : o;
            return (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            );
          })}
        </select>
        <span className="exo-chevron" />
      </span>
    </label>
  );
}
export function Checkbox({
  label,
  checked,
  onChange,
  disabled,
  indeterminate = false,
  state,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  indeterminate?: boolean;
  state?: 'default' | 'hover' | 'focused';
}) {
  const { theme } = useTheme();
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label className="exo-check" data-disabled={disabled} data-theme={theme} data-state={state}>
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <span className="exo-check-indicator" aria-hidden="true">
        <svg className="exo-check-mark" width="12" height="12" viewBox="0 0 18 18">
          <path
            d="M3.8 9.4L7.4 13L14.2 5.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="exo-check-mixed" />
      </span>
      {label && <span className="exo-check-label">{label}</span>}
    </label>
  );
}
export function Switch({
  label,
  checked,
  onChange,
  disabled,
  style,
}: {
  label?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  style?: CSSProperties;
}) {
  const text = useText();
  return (
    <label className="exo-switch-row">
      {label && <span>{label}</span>}
      <button
        className="exo-switch"
        style={style}
        type="button"
        role="switch"
        aria-label={label || text('Umschalten', 'Toggle')}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </label>
  );
}
export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  style,
  state,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  style?: CSSProperties;
  state?: 'default' | 'hover' | 'pressed' | 'focused';
}) {
  const { theme } = useTheme();
  const position =
    Number.isFinite(value) && Number.isFinite(min) && Number.isFinite(max) && max > min
      ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))
      : 0;
  return (
    <label className="exo-slider" data-theme={theme} data-state={state}>
      <span>
        {label}
        <output>{value}</output>
      </span>
      <input
        type="range"
        style={{ '--exo-slider-position': `${position}%`, ...style } as CSSProperties}
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
export function SegmentedControl({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string; icon?: string }[];
  onChange: (v: string) => void;
}) {
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  return (
    <div className="exo-segmented" role="radiogroup" aria-label={label}>
      {options.map((o, i) => (
        <button
          type="button"
          role="radio"
          key={o.value}
          aria-checked={value === o.value}
          tabIndex={selectedIndex === i ? 0 : -1}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            if (
              ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)
            ) {
              e.preventDefault();
              e.stopPropagation();
              const next =
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? options.length - 1
                    : (i +
                        (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) +
                        options.length) %
                      options.length;
              onChange(options[next].value);
              (e.currentTarget.parentElement?.children[next] as HTMLButtonElement)?.focus();
            }
          }}
        >
          {o.icon && <Icon name={o.icon} size={15} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}
export function Tooltip({ children, text }: { children: ReactNode; text: string }) {
  const id = useId();
  return (
    <span className="exo-tooltip-host" aria-describedby={id}>
      {children}
      <span id={id} role="tooltip" className="exo-tooltip">
        {text}
      </span>
    </span>
  );
}
export function Card({
  title,
  subtitle,
  children,
  className = '',
  action,
  style,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <section className={`exo-card ${className}`} style={style}>
      {(title || action) && (
        <header className="exo-card-header">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
export function SettingRow({
  label,
  hint,
  children,
  info,
  disabled,
  controlWidth,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  info?: string;
  disabled?: boolean;
  controlWidth?: number;
}) {
  return (
    <div className="exo-setting-row" data-disabled={disabled}>
      <div>
        <span>{label}</span>
        {info && (
          <Tooltip text={info}>
            <button type="button" aria-label={info} className="exo-info">
              <Icon name="info" size={12} />
            </button>
          </Tooltip>
        )}
        {hint && <small>{hint}</small>}
      </div>
      <div
        className="exo-setting-control"
        style={controlWidth ? { width: controlWidth } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
export type StatusTone = 'neutral' | 'success' | 'warning' | 'error' | 'accent';
export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  style,
}: {
  children: ReactNode;
  tone?: StatusTone;
  dot?: boolean;
  style?: CSSProperties;
}) {
  return (
    <span className="exo-badge" data-tone={tone} style={style}>
      {dot && <i />}
      {children}
    </span>
  );
}
export function StatusPill({
  children,
  tone = 'success',
}: {
  children: ReactNode;
  tone?: StatusTone;
}) {
  return (
    <Badge tone={tone} dot>
      {children}
    </Badge>
  );
}
export function Notice({
  title,
  children,
  tone = 'warning',
  onClose,
}: {
  title?: string;
  children?: ReactNode;
  tone?: StatusTone;
  onClose?: () => void;
}) {
  const text = useText();
  return (
    <aside role={tone === 'error' ? 'alert' : 'status'} className="exo-notice" data-tone={tone}>
      <Icon name={tone === 'error' || tone === 'warning' ? 'warning' : 'info'} />
      <div>
        {title && <strong>{title}</strong>}
        {children && <div>{children}</div>}
      </div>
      {onClose && (
        <IconButton
          icon="close"
          label={text('Schließen', 'Close')}
          onClick={onClose}
          quiet
          size="compact"
        />
      )}
    </aside>
  );
}
export function Progress({
  value,
  label,
  indeterminate,
}: {
  value: number;
  label?: string;
  indeterminate?: boolean;
}) {
  return (
    <div className="exo-progress-wrap">
      {label && (
        <div>
          {label}
          <span>{Math.round(value)}%</span>
        </div>
      )}
      <div
        className="exo-progress"
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={indeterminate ? undefined : value}
        data-indeterminate={indeterminate}
      >
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}
export function Disclosure({
  title,
  children,
  initialOpen = false,
}: {
  title: string;
  children: ReactNode;
  initialOpen?: boolean;
}) {
  return (
    <details className="exo-disclosure" open={initialOpen || undefined}>
      <summary>
        {title}
        <span className="exo-chevron" />
      </summary>
      <div>{children}</div>
    </details>
  );
}
export function KeyValueTable({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="exo-key-values">
      {rows.map((row) => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Menu({
  label,
  items,
}: {
  label: string;
  items: {
    label: string;
    icon?: string;
    onClick: () => void;
    disabled?: boolean;
    destructive?: boolean;
  }[];
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<CSSProperties>();
  const positioned = position !== undefined;
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const entry = useRef<'first' | 'last'>('first');
  const id = useId();
  const theme = useTheme();
  const closeMenu = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  };
  const openMenu = (edge: 'first' | 'last' = 'first') => {
    entry.current = edge;
    setOpen(true);
    if (open) {
      const items = menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      (edge === 'first' ? items?.[0] : items?.[items.length - 1])?.focus();
    }
  };
  useLayoutEffect(() => {
    if (!open || !trigger.current || !menu.current) return;
    const place = () => {
      if (!trigger.current || !menu.current) return;
      const anchor = trigger.current.getBoundingClientRect();
      const scale =
        trigger.current.offsetWidth > 0 && anchor.width > 0
          ? Math.max(0.1, Math.min(4, anchor.width / trigger.current.offsetWidth))
          : 1;
      const desktop = trigger.current
        .closest('[data-testid="desktop-viewport"]')
        ?.getBoundingClientRect();
      const bounds = {
        left: Math.max(8, desktop && desktop.width > 0 ? desktop.left + 4 * scale : 8),
        right: Math.min(
          window.innerWidth - 8,
          desktop && desktop.width > 0 ? desktop.right - 4 * scale : window.innerWidth - 8,
        ),
        top: Math.max(8, desktop && desktop.height > 0 ? desktop.top + 4 * scale : 8),
        bottom: Math.min(
          window.innerHeight - 8,
          desktop && desktop.height > 0 ? desktop.bottom - 4 * scale : window.innerHeight - 8,
        ),
      };
      const availableWidth = Math.max(1, bounds.right - bounds.left);
      const availableHeight = Math.max(1, bounds.bottom - bounds.top);
      const width = Math.min((menu.current.offsetWidth || 190) * scale, availableWidth);
      const height = Math.min((menu.current.offsetHeight || 160) * scale, availableHeight);
      const below = bounds.bottom - anchor.bottom;
      const above = anchor.top - bounds.top;
      const preferredTop =
        below < height + 4 * scale && above > below
          ? anchor.top - height - 4 * scale
          : anchor.bottom + 4 * scale;
      const next: CSSProperties = {
        position: 'fixed',
        left: Math.max(bounds.left, Math.min(anchor.right - width, bounds.right - width)),
        top: Math.max(bounds.top, Math.min(preferredTop, bounds.bottom - height)),
        right: 'auto',
        bottom: 'auto',
        minWidth: Math.min(190, availableWidth / scale),
        maxWidth: availableWidth / scale,
        maxHeight: availableHeight / scale,
        transform: `scale(${scale})`,
        transformOrigin: 'top left',
      };
      setPosition((previous) =>
        JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
      );
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    observer?.observe(trigger.current);
    observer?.observe(menu.current);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer?.disconnect();
    };
  }, [open, items, theme.theme, theme.accent, theme.locale]);
  useLayoutEffect(() => {
    // Browsers cannot focus the hidden measuring frame. Enter only after the
    // visible position is committed, without stealing focus on later moves.
    if (!open || !positioned) return;
    const items = menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    const first = entry.current === 'last' ? items?.[items.length - 1] : items?.[0];
    (first ?? menu.current)?.focus();
  }, [open, positioned]);
  useEffect(() => {
    if (!open) return;
    // Keep a portaled menu in its invoking modal's accessibility ownership.
    const owner = trigger.current?.closest('[role="dialog"][aria-modal="true"]');
    const menuId = `${id}-menu`;
    if (owner)
      owner.setAttribute(
        'aria-owns',
        [
          ...new Set([
            ...(owner.getAttribute('aria-owns')?.split(' ').filter(Boolean) ?? []),
            menuId,
          ]),
        ].join(' '),
      );
    const outside = (event: PointerEvent) => {
      if (isWorkspaceControl(event.target, ref.current)) return;
      const target = event.target as Node | null;
      if (target && !ref.current?.contains(target) && !menu.current?.contains(target))
        setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      if (owner) {
        const remaining = (owner.getAttribute('aria-owns')?.split(' ') ?? []).filter(
          (value) => value !== menuId,
        );
        if (remaining.length) owner.setAttribute('aria-owns', remaining.join(' '));
        else owner.removeAttribute('aria-owns');
      }
    };
  }, [open, id]);
  return (
    <div
      className="exo-menu"
      ref={ref}
      onBlur={(event) => {
        if (isWorkspaceControl(event.relatedTarget, ref.current)) return;
        const next = event.relatedTarget as Node | null;
        if (!next || (!ref.current?.contains(next) && !menu.current?.contains(next)))
          setOpen(false);
      }}
    >
      <button
        type="button"
        className="exo-menu-trigger"
        ref={trigger}
        id={`${id}-trigger`}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            event.stopPropagation();
            openMenu(event.key === 'ArrowUp' ? 'last' : 'first');
          }
        }}
      >
        <Icon name="overflow" />
      </button>
      {open &&
        createPortal(
          <ThemeProvider {...theme} className="exo-menu-portal">
            <div
              ref={menu}
              id={`${id}-menu`}
              tabIndex={-1}
              className="exo-menu-items"
              style={{ ...position, visibility: position ? 'visible' : 'hidden' }}
              role="menu"
              aria-labelledby={`${id}-trigger`}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  e.stopPropagation();
                  closeMenu();
                }
                if (e.key === 'Tab') {
                  // Start the browser's normal Tab movement at the visible invoker.
                  closeMenu();
                }
                if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
                  e.preventDefault();
                  e.stopPropagation();
                  const buttons = Array.from(
                    e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
                  );
                  if (!buttons.length) return;
                  const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
                  const next =
                    e.key === 'Home'
                      ? 0
                      : e.key === 'End'
                        ? buttons.length - 1
                        : (i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
                  buttons[next]?.focus();
                }
                if (e.key === ' ' || e.key === 'Enter') {
                  // Native button activation still runs, without triggering editor shortcuts.
                  e.stopPropagation();
                }
              }}
            >
              {items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  disabled={item.disabled}
                  data-tone={item.destructive ? 'error' : undefined}
                  onClick={() => {
                    closeMenu();
                    item.onClick();
                  }}
                >
                  {item.icon && <Icon name={item.icon} size={15} />}
                  {item.label}
                </button>
              ))}
            </div>
          </ThemeProvider>,
          document.body,
        )}
    </div>
  );
}
function dialogTabStops(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href],button,input,select,textarea,summary,[tabindex],[contenteditable="true"]',
    ),
  )
    .filter((element) => {
      if (element.matches(':disabled,input[type="hidden"]') || element.closest('[hidden],[inert]'))
        return false;
      if (
        element.tabIndex < 0 &&
        !(element.matches('[contenteditable="true"]') && !element.hasAttribute('tabindex'))
      )
        return false;
      for (
        let ancestor: HTMLElement | null = element;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        const style = window.getComputedStyle(ancestor);
        if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          style.visibility === 'collapse'
        )
          return false;
        if (
          ancestor instanceof HTMLDetailsElement &&
          !ancestor.open &&
          !ancestor.querySelector('summary')?.contains(element)
        )
          return false;
        if (ancestor === root) break;
      }
      return true;
    })
    .sort((a, b) => (a.tabIndex || Infinity) - (b.tabIndex || Infinity));
}

export function Dialog({
  open,
  title,
  children,
  onClose,
  footer,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const text = useText();
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const stops = dialogTabStops(ref.current);
    const preferred = stops.find((element) => element.dataset.dialogInitialFocus === 'true');
    (preferred ?? stops[0] ?? ref.current)?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div
      className="exo-dialog-backdrop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        className="exo-dialog"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        onKeyDown={(e) => {
          if (e.defaultPrevented) return;
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }
          if (e.key === 'Tab') {
            const items = dialogTabStops(ref.current);
            const first = items[0],
              last = items[items.length - 1];
            if (!items.length) {
              e.preventDefault();
              ref.current?.focus();
            } else if (
              e.shiftKey &&
              (document.activeElement === first || document.activeElement === ref.current)
            ) {
              e.preventDefault();
              last?.focus();
            } else if (
              !e.shiftKey &&
              (document.activeElement === last || document.activeElement === ref.current)
            ) {
              e.preventDefault();
              first?.focus();
            }
          }
        }}
      >
        <header>
          <h2 id={id}>{title}</h2>
          <IconButton icon="close" label={text('Schließen', 'Close')} onClick={onClose} quiet />
        </header>
        <div className="exo-dialog-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}
export function AudioMeter({ value, label }: { value: number; label?: string }) {
  const levels = Array.from({ length: 28 }, (_, i) => i);
  return (
    <div
      className="exo-audio-meter"
      role="meter"
      aria-label={label || 'Audio level'}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {label && <span>{label}</span>}
      <div>
        {levels.map((i) => (
          <i
            key={i}
            data-lit={value >= (i / 27) * 100}
            data-peak={i > 24 ? 'red' : i > 20 ? 'yellow' : undefined}
          />
        ))}
      </div>
      <small>{value === 0 ? '−∞' : `${Math.round(value * 0.6 - 60)} dB`}</small>
    </div>
  );
}
export function Waveform({
  seed = 7,
  color = 'currentColor',
  height = 30,
}: {
  seed?: number;
  color?: string;
  height?: number;
}) {
  return (
    <svg
      className="exo-waveform"
      width="100%"
      height={height}
      viewBox="0 0 600 48"
      preserveAspectRatio="none"
      aria-label="Synthetic audio waveform"
      role="img"
    >
      {Array.from({ length: 160 }, (_, i) => {
        const h = 3 + Math.abs(Math.sin(i * 1.27 + seed) * Math.cos(i * 0.37)) * 40;
        return (
          <path
            key={i}
            d={`M${i * 3.77} ${24 - h / 2}v${h}`}
            stroke={color}
            strokeWidth="1.7"
            opacity="0.65"
          />
        );
      })}
      <path d="M0 24H600" stroke={color} opacity=".3" />
    </svg>
  );
}
export function Sparkline({
  values = [8, 14, 11, 23, 17, 28, 20, 26, 22, 31],
}: {
  values?: number[];
}) {
  return (
    <svg viewBox="0 0 120 40" className="exo-sparkline" role="img" aria-label="Sample trend">
      <polyline
        points={values
          .map((v, i) => `${(i * 120) / Math.max(1, values.length - 1)},${40 - v}`)
          .join(' ')}
        fill="none"
        stroke="var(--exo-accent)"
        strokeWidth="2"
      />
    </svg>
  );
}
export function TestCard() {
  const text = useText();
  return (
    <div
      className="exo-test-card"
      role="img"
      aria-label={text(
        'Synthetische Farbtestkarte 1920 mal 1080',
        'Synthetic 1920 by 1080 color test card',
      )}
    >
      <div className="exo-color-bars">
        {['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'].map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
      </div>
      <div className="exo-gray-bars">
        {Array.from({ length: 8 }, (_, index) => {
          const level = Math.round((255 * index) / 7);
          return `rgb(${level}, ${level}, ${level})`;
        }).map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
      </div>
      <div className="exo-card-grid" />
      <div className="exo-test-circle">
        <span />
      </div>
      <b>TEST CARD 1920x1080</b>
    </div>
  );
}
export function RidgeScene({
  time = 42.5,
  thumbnail = false,
}: {
  time?: number;
  thumbnail?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 822 462"
      className="exo-ridge-scene"
      role="img"
      aria-label="Synthetic Ridge Run preview"
    >
      <defs>
        <linearGradient id="ridge-sky" x2="0" y2="1">
          <stop stopColor="#185542" />
          <stop offset="1" stopColor="#ce4c98" />
        </linearGradient>
        <linearGradient id="ridge-road" x2="0" y2="1">
          <stop stopColor="#676632" />
          <stop offset="1" stopColor="#22240f" />
        </linearGradient>
      </defs>
      <rect width="822" height="300" fill="url(#ridge-sky)" />
      <circle cx="706" cy="112" r="32" fill="#ff8fa1" />
      <path
        d="M0 288L37 150L103 269L154 201L216 272L294 206L349 283L411 160L461 270L506 177L569 275L624 172L704 287L764 177L822 288"
        fill="#214423"
      />
      <path
        d="M0 288L39 176L97 277L175 220L212 278L272 211L331 278L386 208L449 277L515 207L584 286L647 196L692 287Z"
        fill="#345c3a"
      />
      <rect y="287" width="822" height="175" fill="url(#ridge-road)" />
      <path
        d="M25 400H100M160 400H235M300 400H375M440 400H515M580 400H655M720 400H795"
        stroke="#bebea1"
        strokeWidth="6"
        strokeDashoffset={time * 3}
      />
      <g transform={`translate(${278 + Math.sin(time / 9) * 5},323)`}>
        <rect width="115" height="42" rx="8" fill="#ca25df" />
        <circle cx="20" cy="44" r="10" fill="#101720" />
        <circle cx="94" cy="44" r="10" fill="#101720" />
      </g>
      <rect x="12" y="12" width="196" height="18" rx="4" fill="#102f27" />
      <rect x="15" y="15" width="145" height="12" rx="3" fill="#52d18e" />
      {!thumbnail && (
        <text x="12" y="54" fill="#dde8e0" fontSize="14" fontFamily="monospace">
          SCORE 2777
        </text>
      )}
      <rect x="718" y="12" width="92" height="92" rx="6" fill="#091b15" opacity=".7" />
      <circle cx="738" cy="50" r="4" fill="#ddd" />
    </svg>
  );
}
export function ScrollView({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`exo-scroll ${className}`} tabIndex={0}>
      {children}
    </div>
  );
}
export function Notification({
  title,
  children,
  onDismiss,
}: {
  title: string;
  children?: ReactNode;
  onDismiss: () => void;
}) {
  return (
    <Notice title={title} tone="success" onClose={onDismiss}>
      {children}
    </Notice>
  );
}
function revealNavItem(nav: HTMLElement, item: HTMLElement) {
  const left = item.offsetLeft;
  const wanted =
    left - 12 < nav.scrollLeft
      ? left - 12
      : Math.max(nav.scrollLeft, left + item.offsetWidth + 12 - nav.clientWidth);
  nav.scrollLeft = Math.max(0, Math.min(nav.scrollWidth - nav.clientWidth, wanted));
}
export function Tabs({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  const text = useText();
  const strip = useRef<HTMLElement>(null);
  const optionKey = options.map((option) => `${option.value}:${option.label}`).join('|');
  useLayoutEffect(() => {
    const nav = strip.current;
    if (!nav) return;
    const reveal = () => {
      const focused =
        document.activeElement instanceof HTMLButtonElement && nav.contains(document.activeElement)
          ? document.activeElement
          : undefined;
      const selected = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (focused || selected) revealNavItem(nav, (focused || selected)!);
    };
    reveal();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    nav.querySelectorAll('button').forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [value, optionKey]);
  return (
    <nav
      ref={strip}
      className="exo-tabs"
      aria-label={text('Seitennavigation', 'Page navigation')}
      onFocusCapture={(event) => {
        if (event.target instanceof HTMLButtonElement)
          revealNavItem(event.currentTarget, event.target);
      }}
      onKeyDown={(event) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        const buttons = Array.from(
          event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
        );
        const index = buttons.indexOf(event.target as HTMLButtonElement);
        if (index < 0 || !buttons.length) return;
        event.preventDefault();
        const next =
          buttons[
            (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
          ];
        next.focus();
        revealNavItem(event.currentTarget, next);
      }}
    >
      {options.map((o) => (
        <NavTab key={o.value} selected={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </NavTab>
      ))}
    </nav>
  );
}
export function StatusTile({
  title,
  value,
  tone = 'success',
  children,
}: {
  title: string;
  value: string;
  tone?: StatusTone;
  children?: ReactNode;
}) {
  return (
    <Card title={title}>
      <div className="exo-status-value">
        <StatusPill tone={tone}>{value}</StatusPill>
        <Sparkline />
      </div>
      {children}
    </Card>
  );
}
export function ConfirmDialog({
  open,
  title,
  children,
  onClose,
  onConfirm,
  destructive = false,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
  destructive?: boolean;
}) {
  const text = useText();
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button data-dialog-initial-focus="true" onClick={onClose}>
            {text('Abbrechen', 'Cancel')}
          </Button>
          <Button tone={destructive ? 'destructive' : 'primary'} onClick={onConfirm}>
            {destructive ? text('Löschen', 'Delete') : text('Bestätigen', 'Confirm')}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}
export function LevelMeterScale({ active = true }: { active?: boolean } = {}) {
  return (
    <div className="exo-level-scale" aria-hidden="true" data-active={active}>
      {[-60, -40, -20, -6, 0].map((db) => (
        <span key={db} style={{ left: `${((db + 60) / 60) * 100}%` }}>
          {db}
        </span>
      ))}
    </div>
  );
}
export function PipelineFlow({ steps, current = 0 }: { steps: string[]; current?: number }) {
  return (
    <ol className="exo-pipeline">
      {steps.map((s, i) => (
        <li key={s} data-current={i === current} data-done={i < current}>
          <span>{i < current ? <Icon name="check" size={12} /> : i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}
export function InfoButton({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="exo-info-popover">
      <IconButton label={text} icon="info" size="compact" quiet onClick={() => setOpen(!open)} />
      {open && <span role="status">{text}</span>}
    </span>
  );
}

/** Source: ExoLinkButton.qml. A quiet action keeps button semantics. */
export function LinkButton(props: ButtonProps) {
  return <Button {...props} quiet />;
}

/** Source: ExoNavTab.qml. Shared by the shell and isolated navigation patterns. */
export function NavTab({
  selected,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={`exo-nav-tab ${className}`}
      aria-current={selected ? 'page' : undefined}
    >
      <span className="exo-nav-label">{children}</span>
      <span className="exo-nav-measure" data-weight="500" aria-hidden="true" inert>
        {children}
      </span>
      <span className="exo-nav-measure" data-weight="600" aria-hidden="true" inert>
        {children}
      </span>
    </button>
  );
}

/** Source: ExoFieldErrorMark.qml. The error is discoverable by keyboard focus. */
export function FieldErrorMark({ message }: { message: string }) {
  if (!message) return null;
  return (
    <Tooltip text={message}>
      <IconButton icon="warning" label={message} size="compact" quiet className="exo-error-mark" />
    </Tooltip>
  );
}

/** Source: ExoIssueCard.qml. Actions are explicit and local to the caller. */
export function IssueCard({
  title,
  description,
  tone = 'warning',
  action,
  onAction,
}: {
  title: string;
  description: string;
  tone?: 'warning' | 'error';
  action?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="exo-issue-card">
      <Notice title={title} tone={tone}>
        {description}
      </Notice>
      {action && onAction && (
        <div className="exo-issue-action">
          <Button size="compact" onClick={onAction}>
            {action}
          </Button>
        </div>
      )}
    </Card>
  );
}

/** Source: ExoLastSessionCard.qml. Fixture values never imply live telemetry. */
export function LastSessionCard({
  title = 'Last session',
  filename,
  duration,
  size,
  status = 'Complete',
}: {
  title?: string;
  filename: string;
  duration: string;
  size: string;
  status?: string;
}) {
  const text = useText();
  return (
    <Card title={title} action={<StatusPill>{status}</StatusPill>}>
      <KeyValueTable
        rows={[
          { label: text('Aufnahme', 'Recording'), value: filename },
          { label: text('Dauer', 'Duration'), value: <code>{duration}</code> },
          { label: text('Größe', 'Size'), value: <code>{size}</code> },
        ]}
      />
    </Card>
  );
}

/** Source: ExoReferenceRow.qml. The expanded body is an inspectable shared slot. */
export function ReferenceRow({
  title,
  summary,
  status = 'PASS',
  tone = 'success',
  children,
  onRun,
}: {
  title: string;
  summary: string;
  status?: string;
  tone?: StatusTone;
  children: ReactNode;
  onRun?: () => void;
}) {
  const text = useText();
  return (
    <section className="exo-reference-row">
      <header>
        <Badge tone={tone}>{status}</Badge>
        <span>{summary}</span>
        {onRun && (
          <Button quiet size="compact" onClick={onRun}>
            {text('Erneut ausführen', 'Run again')}
          </Button>
        )}
      </header>
      <Disclosure title={title}>{children}</Disclosure>
    </section>
  );
}

/** Source: ExoPipelineStepCard.qml. Kept distinct from the process-step list. */
export function PipelineStepCard({
  title,
  value,
  detail,
  tone = 'success',
}: {
  title: string;
  value: string;
  detail?: string;
  tone?: StatusTone;
}) {
  return (
    <section className="exo-pipeline-step" data-tone={tone}>
      <StatusPill tone={tone}>{title}</StatusPill>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </section>
  );
}

/** Source: ExoSetupHeader.qml. App-owned chrome only; no OS permission surface. */
export function SetupHeader({
  mode = 'Setup',
  version = '0.11.0',
  onClose,
}: {
  mode?: string;
  version?: string;
  onClose?: () => void;
}) {
  const text = useText();
  return (
    <header className="exo-setup-header">
      <Brand />
      <span>{mode}</span>
      <code>{version}</code>
      <span className="exo-spacer" />
      {onClose && (
        <IconButton
          icon="close"
          label={text('Schließen', 'Close')}
          quiet
          size="compact"
          onClick={onClose}
        />
      )}
    </header>
  );
}

/** Source: ExoSetupProgress.qml. Uses the shared, bounded progress primitive. */
export function SetupProgress({
  title,
  detail,
  value,
  onCancel,
}: {
  title: string;
  detail?: string;
  value: number;
  onCancel?: () => void;
}) {
  const text = useText();
  return (
    <section className="exo-setup-progress">
      <h3>{title}</h3>
      <Progress value={value} />
      <div>
        <span>{detail}</span>
        {onCancel && (
          <Button quiet size="compact" onClick={onCancel}>
            {text('Abbrechen', 'Cancel')}
          </Button>
        )}
      </div>
    </section>
  );
}

export interface SessionEvent {
  id: string;
  time: string;
  label: string;
  detail?: string;
  tone?: StatusTone;
}
/** Source: ExoSessionTimeline.qml. Callers supply deterministic events. */
export function SessionTimeline({ events }: { events: SessionEvent[] }) {
  return (
    <ol className="exo-session-timeline">
      {events.map((event) => (
        <li key={event.id}>
          <time>{event.time}</time>
          <div>
            <Badge tone={event.tone ?? 'neutral'} dot>
              {event.label}
            </Badge>
            {event.detail && <p>{event.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Source: ExoScrollBar.qml. This optional control drives an explicit scroll target. */
export function ScrollBar({
  controls,
  label = 'Scroll position',
  value,
  onChange,
  orientation = 'vertical',
}: {
  controls: string;
  label?: string;
  value: number;
  onChange: (value: number) => void;
  orientation?: 'horizontal' | 'vertical';
}) {
  const pointerValue = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio =
      orientation === 'vertical'
        ? (event.clientY - bounds.top) / bounds.height
        : (event.clientX - bounds.left) / bounds.width;
    onChange(Math.max(0, Math.min(100, ratio * 100)));
  };
  return (
    <div
      className="exo-scrollbar-control"
      role="scrollbar"
      tabIndex={0}
      aria-label={label}
      aria-controls={controls}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      aria-orientation={orientation}
      data-orientation={orientation}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pointerValue(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) pointerValue(event);
      }}
      onPointerUp={(event) => event.currentTarget.releasePointerCapture(event.pointerId)}
      onKeyDown={(event) => {
        const delta = (
          {
            ArrowDown: 2,
            ArrowRight: 2,
            ArrowUp: -2,
            ArrowLeft: -2,
            PageDown: 20,
            PageUp: -20,
          } as Record<string, number>
        )[event.key];
        if (delta !== undefined || event.key === 'Home' || event.key === 'End') {
          event.preventDefault();
          onChange(
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? 100
                : Math.max(0, Math.min(100, value + delta)),
          );
        }
      }}
    >
      <span
        style={
          orientation === 'vertical'
            ? { top: `${Math.max(0, Math.min(100, value)) * 0.8}%` }
            : { left: `${Math.max(0, Math.min(100, value)) * 0.8}%` }
        }
      />
    </div>
  );
}

export {
  LinkButton as ExoLinkButton,
  NavTab as ExoNavTab,
  FieldErrorMark as ExoFieldErrorMark,
  IssueCard as ExoIssueCard,
  LastSessionCard as ExoLastSessionCard,
  ReferenceRow as ExoReferenceRow,
  PipelineStepCard as ExoPipelineStepCard,
  SetupHeader as ExoSetupHeader,
  SetupProgress as ExoSetupProgress,
  SessionTimeline as ExoSessionTimeline,
  ScrollBar as ExoScrollBar,
};
export {
  Button as ExoButton,
  IconButton as EditActionButton,
  TextField as ExoTextField,
  NumberField as ExoNumberField,
  SearchField as ExoSearchField,
  Select as ExoSelect,
  Checkbox as ExoCheckBox,
  Switch as ExoSwitch,
  Slider as ExoSlider,
  SegmentedControl as ExoSegmentedControl,
  Card as ExoCard,
  Badge as ExoBadge,
  Notice as ExoNotice,
  SettingRow as ExoSettingRow,
  AudioMeter as ExoLevelMeter,
  Progress as ExoProgressBar,
  Menu as ExoMenu,
  Brand as ExoBrandMark,
  KeyValueTable as ExoKeyValueTable,
  ScrollView as ExoScrollView,
  Disclosure as ExoDisclosure,
  Sparkline as ExoSparkline,
  StatusPill as ExoStatusPill,
  StatusTile as ExoStatusTile,
  ConfirmDialog as ExoConfirmDialog,
  Tooltip as ExoTipChip,
  InfoButton as ExoInfoButton,
  LevelMeterScale as ExoLevelMeterScale,
  PipelineFlow as ExoPipelineFlow,
};

// Product controls shared by application simulations and standalone compositions.
export { AudioRoutingPanel, AudioTrackCard, AudioSourceDetailsPopup } from './AudioRouting';
export { HotkeyCaptureField } from './HotkeyCaptureField';
export { NativeOverlayCard } from './NativeOverlayCard';
export { RecordingReview } from './RecordingReview';
export { RecordSourcePicker } from './RecordSourcePicker';
export { VisualSettingsForm } from './VisualSettingsForm';
export type { VisualSettingsRow, VisualSettingContext } from './VisualSettingsForm';
export { RecordSplitButton } from './RecordSplitButton';
export type { RecordSplitButtonProps, CountdownDelay } from './RecordSplitButton';
export { RecordSourceToggle } from './RecordSourceToggle';
export type { RecordSourceToggleProps } from './RecordSourceToggle';
export { RecordActionButton } from './RecordActionButton';
export type { RecordActionButtonProps } from './RecordActionButton';
export { RecordControlFrame } from './RecordControlFrame';
export { NativePopup } from './NativePopup';
export { PreviewMetricsOverlay } from './PreviewMetricsOverlay';
export type { PreviewMetricsOverlayProps } from './PreviewMetricsOverlay';
export { RecordPreviewChrome } from './RecordPreviewChrome';
export type { RecordPreviewChromeProps } from './RecordPreviewChrome';
export { RecordSceneOverlay, moveSceneRect } from './RecordSceneOverlay';
export type { RecordSceneOverlayProps, SceneRect, SceneCorner } from './RecordSceneOverlay';
export { SceneItemContextMenu, sameSceneItemTarget } from './SceneItemContextMenu';
export type {
  SceneItemContextMenuProps,
  SceneItemIdentity,
  SceneItemMenuTarget,
  SceneItemMenuEntry,
  SceneItemCommand,
} from './SceneItemContextMenu';
export { GamepadOverlayControls, GamepadOverlaySettingsPanel } from './GamepadOverlayControls';
export type {
  GamepadOverlayControlsProps,
  GamepadOverlaySettingsPanelProps,
} from './GamepadOverlayControls';
