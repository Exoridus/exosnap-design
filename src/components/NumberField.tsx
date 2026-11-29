import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useText } from '../locales';
import { Icon } from './index';
import './number-field.css';

export interface NumberFieldProps {
  label?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  suffix?: string;
  errorText?: string;
  style?: CSSProperties;
  /** Application-only signal; not a portable authoring property. */
  onDraftChange?: (pending: boolean) => void;
}

interface Draft {
  text: string;
  edited: boolean;
}

function parseDraft(text: string, min: number, max: number): number | undefined {
  const normalized = text.trim().replace(/\u2212/g, '-');
  // Match native StandardNotation. An empty/intermediate draft is not zero.
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return;
  const value = Number(normalized);
  return Number.isFinite(value) && value >= min && value <= max ? value : undefined;
}

function fractionalPlaces(value: number) {
  const [coefficient, exponent = '0'] = String(value).split('e');
  return Math.max(0, (coefficient.split('.')[1]?.length || 0) - Number(exponent));
}

function steppedValue(value: number, step: number, direction: number) {
  const scale = 10 ** Math.min(12, Math.max(fractionalPlaces(value), fractionalPlaces(step)));
  return Math.round((value + step * direction) * scale) / scale;
}

/** Source: ExoNumberField.qml. The text draft and committed number have separate lifetimes. */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  disabled = false,
  suffix = '',
  errorText = '',
  style,
  onDraftChange,
}: NumberFieldProps) {
  const text = useText();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const lower = Number.isFinite(min) ? min! : -Infinity;
  const upper = Number.isFinite(max) ? max! : Infinity;
  const bottom = Math.min(lower, upper);
  const top = Math.max(lower, upper);
  const increment = Number.isFinite(step) && step > 0 ? step : 1;
  const name = label || text('Wert', 'Value');
  const displayed = !disabled && draft ? draft.text : String(value);
  const parsed = parseDraft(displayed, bottom, top);
  const invalidDraft = !disabled && !!draft?.edited && parsed === undefined;
  const numericValue = parseDraft(displayed, -Infinity, Infinity);
  const pending = !disabled && !!draft?.edited && parsed !== undefined && parsed !== value;
  const stepBase = parsed ?? value;

  useEffect(() => onDraftChange?.(pending), [onDraftChange, pending]);
  useEffect(() => () => onDraftChange?.(false), [onDraftChange]);

  const apply = (next: number) => {
    setDraft(null);
    if (!disabled && Number.isFinite(next) && next !== value) onChange(next);
  };
  const commit = () => {
    const next = draft?.edited ? parseDraft(draft.text, bottom, top) : undefined;
    setDraft(null);
    if (!disabled && next !== undefined && next !== value) onChange(next);
  };
  const move = (direction: number) => {
    if (disabled) return;
    const next = Math.min(top, Math.max(bottom, steppedValue(stepBase, increment, direction)));
    apply(next);
  };

  return (
    <div className="exo-field exo-number-field" data-disabled={disabled || undefined}>
      {label && (
        <span className="exo-number-label">
          <label htmlFor={id}>{label}</label>
        </span>
      )}
      <div
        className="exo-number-control"
        data-error={!!errorText || undefined}
        title={errorText || undefined}
      >
        <input
          ref={input}
          id={id}
          aria-label={name}
          aria-describedby={suffix || errorText ? `${id}-description` : undefined}
          aria-invalid={!!errorText || invalidDraft || undefined}
          aria-valuemin={Number.isFinite(bottom) ? bottom : undefined}
          aria-valuemax={Number.isFinite(top) ? top : undefined}
          aria-valuenow={numericValue ?? (Number.isFinite(value) ? value : undefined)}
          aria-valuetext={
            invalidDraft
              ? displayed || text('Leer', 'Empty')
              : suffix
                ? `${displayed} ${suffix}`
                : undefined
          }
          style={style}
          type="text"
          role="spinbutton"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={displayed}
          disabled={disabled}
          onFocus={() => setDraft({ text: String(value), edited: false })}
          onChange={(event) => setDraft({ text: event.target.value, edited: true })}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || disabled) return;
            if (event.key === 'Enter' || event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              if (event.key === 'Enter') commit();
              else setDraft(null);
              return;
            }
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault();
              move(event.key === 'ArrowUp' ? 1 : -1);
            } else if (event.key === 'Home' && Number.isFinite(bottom)) {
              event.preventDefault();
              apply(bottom);
            } else if (event.key === 'End' && Number.isFinite(top)) {
              event.preventDefault();
              apply(top);
            }
          }}
        />
        {suffix && (
          <span className="exo-number-suffix" aria-hidden="true">
            {suffix}
          </span>
        )}
        {errorText && (
          <span className="exo-number-error" aria-hidden="true">
            <Icon name="warning" size={16} />
          </span>
        )}
        <div className="exo-number-steppers">
          {([1, -1] as const).map((direction) => (
            <button
              key={direction}
              type="button"
              tabIndex={-1}
              aria-label={
                direction > 0
                  ? text(`${name} erhöhen`, `Increase ${name}`)
                  : text(`${name} verringern`, `Decrease ${name}`)
              }
              disabled={disabled || (direction > 0 ? stepBase >= top : stepBase <= bottom)}
              onPointerDown={(event) => {
                // Keep the active text draft until click; a cancelled press is not an edit.
                if (event.button === 0) event.preventDefault();
              }}
              onClick={() => {
                input.current?.focus();
                move(direction);
              }}
            >
              <Icon name={direction > 0 ? 'plus' : 'minus'} size={12} />
            </button>
          ))}
        </div>
      </div>
      {(suffix || errorText) && (
        <span id={`${id}-description`} hidden>
          {errorText || suffix}
        </span>
      )}
    </div>
  );
}
