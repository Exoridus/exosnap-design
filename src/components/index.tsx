import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useText } from '../locales';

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
  size = 'normal',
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
      data-size={size}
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
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
  type?: string;
  error?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <label className={`exo-field ${className}`}>
      {label && <span>{label}</span>}
      <input
        id={id}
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
  return (
    <div className="exo-search">
      <Icon name="search" size={16} />
      <TextField {...props} type="search" />
    </div>
  );
}
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  disabled,
  suffix,
}: {
  label?: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  suffix?: string;
}) {
  return (
    <label className="exo-field exo-number-field">
      {label && <span>{label}</span>}
      <div>
        <input
          aria-label={label || 'Value'}
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n))
              onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n)));
          }}
        />
        {suffix && <span className="exo-muted">{suffix}</span>}
      </div>
    </label>
  );
}
export function Select({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label?: string;
  value: string;
  options: (string | { value: string; label: string })[];
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="exo-field exo-select">
      {label && <span>{label}</span>}
      <span className="exo-select-wrap">
        <select
          aria-label={label || 'Select'}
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
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  indeterminate?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label className="exo-check" data-disabled={disabled}>
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <span>{label}</span>
    </label>
  );
}
export function Switch({
  label,
  checked,
  onChange,
  disabled,
}: {
  label?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="exo-switch-row">
      {label && <span>{label}</span>}
      <button
        className="exo-switch"
        type="button"
        role="switch"
        aria-label={label || 'Toggle'}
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
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}) {
  return (
    <label className="exo-slider">
      <span>
        {label}
        <output>{value}</output>
      </span>
      <input
        type="range"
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
  return (
    <div className="exo-segmented" role="radiogroup" aria-label={label}>
      {options.map((o, i) => (
        <button
          type="button"
          role="radio"
          key={o.value}
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
              e.preventDefault();
              const next =
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? options.length - 1
                    : (i + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length;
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
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  info?: string;
  disabled?: boolean;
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
      <div className="exo-setting-control">{children}</div>
    </div>
  );
}
export type StatusTone = 'neutral' | 'success' | 'warning' | 'error' | 'accent';
export function Badge({
  children,
  tone = 'neutral',
  dot = false,
}: {
  children: ReactNode;
  tone?: StatusTone;
  dot?: boolean;
}) {
  return (
    <span className="exo-badge" data-tone={tone}>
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
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details className="exo-menu" ref={ref}>
      <summary aria-label={label} title={label}>
        <Icon name="overflow" />
      </summary>
      <div
        className="exo-menu-items"
        role="menu"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            ref.current?.removeAttribute('open');
            ref.current?.querySelector('summary')?.focus();
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const buttons = Array.from(
              e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
            );
            const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
            buttons[
              (i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
            ]?.focus();
          }
        }}
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            data-tone={item.destructive ? 'error' : undefined}
            onClick={() => {
              item.onClick();
              ref.current?.removeAttribute('open');
            }}
          >
            {item.icon && <Icon name={item.icon} size={15} />}
            {item.label}
          </button>
        ))}
      </div>
    </details>
  );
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
    const first = ref.current?.querySelector<HTMLElement>('button,input,select,[tabindex="0"]');
    first?.focus();
    return () => previous?.focus();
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
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
          if (e.key === 'Tab') {
            const items = Array.from(
              ref.current?.querySelectorAll<HTMLElement>(
                'button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]',
              ) || [],
            );
            const first = items[0],
              last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last?.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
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
  return (
    <div className="exo-test-card" aria-label="Synthetic 1920 by 1080 color test card">
      <div className="exo-color-bars">
        {['#bfbfbf', '#bfbf00', '#00bfbf', '#00bf00', '#bf00bf', '#bf0000', '#0000bf'].map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
      </div>
      <div className="exo-gray-bars">
        {['#000', '#252525', '#484848', '#737373', '#aaa', '#d8d8d8', '#fff'].map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
      </div>
      <div className="exo-card-grid" />
      <div className="exo-test-circle">
        <span />
      </div>
      <b>TEST CARD 1920×1080</b>
    </div>
  );
}
export function RidgeScene({ time = 42.5 }: { time?: number }) {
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
      <text x="12" y="54" fill="#dde8e0" fontSize="14" fontFamily="monospace">
        SCORE 2777
      </text>
      <rect x="718" y="12" width="92" height="92" rx="6" fill="#091b15" opacity=".7" />
      <circle cx="738" cy="50" r="4" fill="#ddd" />
    </svg>
  );
}
export function Brand({
  wordmark = true,
  active = false,
}: {
  wordmark?: boolean;
  active?: boolean;
}) {
  return (
    <span className="exo-brand" data-active={active}>
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="none" stroke="var(--exo-accent)" />
        <circle cx="10" cy="10" r="4.8" fill="none" stroke="var(--exo-text-secondary)" />
        <circle cx="10" cy="10" r="1.8" fill="var(--exo-accent)" />
      </svg>
      {wordmark && (
        <strong>
          exo<span>snap</span>
        </strong>
      )}
    </span>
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
export function Tabs({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <nav className="exo-tabs" aria-label="Tabs">
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          aria-current={value === o.value ? 'page' : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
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
          <Button onClick={onClose}>{text('Abbrechen', 'Cancel')}</Button>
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
export function LevelMeterScale() {
  return (
    <div className="exo-level-scale">
      {['−60', '−36', '−18', '−6', '0 dB'].map((v) => (
        <span key={v}>{v}</span>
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
