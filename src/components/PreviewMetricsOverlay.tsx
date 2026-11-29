import { useId, type CSSProperties } from 'react';
import { useText } from '../locales';
import { tokens, useTheme } from '../tokens/theme';
import './native-recorder-controls.css';

export interface PreviewMetricsOverlayProps {
  frameReady: boolean;
  presentationRate: number;
  sourceDeliveryRate: number;
  frameTimeP95Ms: number;
  frameTimeP99Ms: number;
  expanded?: boolean;
  onToggle: (expanded: boolean) => void;
  style?: CSSProperties;
}
/** Controlled metrics from PreviewMetricsOverlay.qml; callers identify fixture values externally. */
export function PreviewMetricsOverlay({
  frameReady,
  presentationRate,
  sourceDeliveryRate,
  frameTimeP95Ms,
  frameTimeP99Ms,
  expanded = false,
  onToggle,
  style,
}: PreviewMetricsOverlayProps) {
  const text = useText();
  const { accent } = useTheme();
  const id = useId();
  const format = (value: number, places: number) =>
    Number.isFinite(value) ? value.toFixed(places) : '—';
  const overlay = {
    '--metrics-accent': tokens.fixedDark.overlayAccent[accent],
    '--metrics-ink': tokens.fixedDark.overlayInk,
    '--metrics-secondary': tokens.fixedDark.overlayInkSecondary,
    ...style,
  } as CSSProperties;
  return (
    <div
      className="exo-preview-metrics"
      style={overlay}
      data-native-source="app/quick/ExoSnap/Quick/PreviewMetricsOverlay.qml"
    >
      <button
        type="button"
        data-frame-ready={frameReady || undefined}
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => onToggle(!expanded)}
      >
        {expanded
          ? text('Szenenmetriken ausblenden', 'Hide scene metrics')
          : text('Szenenmetriken anzeigen', 'Show scene metrics')}
      </button>
      {expanded && (
        <section
          id={id}
          className="exo-preview-metrics-panel"
          aria-label={text('Szenenmetriken', 'Scene metrics')}
        >
          <strong>{text('QML-OVERLAY · NICHT IM FRAME', 'QML OVERLAY · NOT IN FRAME')}</strong>
          <span>
            {text('Ausgabe', 'Delivery')} {format(sourceDeliveryRate, 1)} · {text('Szene', 'scene')}{' '}
            {format(presentationRate, 1)} fps
          </span>
          <span>
            p95 / p99&nbsp; {format(frameTimeP95Ms, 2)} / {format(frameTimeP99Ms, 2)} ms
          </span>
        </section>
      )}
    </div>
  );
}
