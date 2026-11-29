import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import samplesData from '../../references/public-samples.json';
import { assetUrl, Button, Select } from '../components';
import './reference.css';

export type ComparisonMode = 'off' | 'side-by-side' | 'overlay' | 'difference';
export interface NativeSample {
  id: string;
  file: string;
  nativeCapture: string;
  sha256: string;
  width: number;
  height: number;
  appearance: string;
  accent: string;
  locale: string;
  compositionKeys: string[];
}
export const publicSamples = samplesData.samples as NativeSample[];

function ScaledStage({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(width);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="reference-stage" ref={ref} style={{ aspectRatio: `${width}/${height}` }}>
      <div
        className="reference-stage-native"
        style={{ width, height, transform: `scale(${available / width})` }}
      >
        {children}
      </div>
    </div>
  );
}

export interface ReferenceCompareProps {
  children: ReactNode;
  referenceId?: string;
  mode?: ComparisonMode;
  theme?: 'dark' | 'light';
  accent?: string;
  locale?: 'de' | 'en';
  width?: number;
  height?: number;
  onModeChange?: (mode: ComparisonMode) => void;
}

/** Compares the actual supplied React child with original native evidence.
 * No screenshot is used as an interactive application surface.
 */
export function ReferenceCompare({
  children,
  referenceId,
  mode = 'off',
  theme,
  accent,
  locale,
  width = 1280,
  height = 800,
  onModeChange,
}: ReferenceCompareProps) {
  const [selected, setSelected] = useState<string>();
  const [localMode, setLocalMode] = useState<ComparisonMode>();
  const [opacity, setOpacity] = useState(50);
  const [localImage, setLocalImage] = useState<{ url: string; name: string }>();
  const [error, setError] = useState('');
  const imageRef = useRef<HTMLInputElement>(null);
  const activeMode = onModeChange ? mode : (localMode ?? mode);
  const requested = selected ?? referenceId;
  const sample = publicSamples.find(
    (item) =>
      item.id === requested ||
      item.nativeCapture === requested ||
      item.compositionKeys.includes(requested ?? ''),
  );
  const source = localImage?.url ?? (sample ? assetUrl(sample.file) : undefined);
  const choices = publicSamples.filter(
    (item) => (!theme || item.appearance === theme) && (!locale || item.locale === locale),
  );
  const allChoices = sample && !choices.includes(sample) ? [sample, ...choices] : choices;
  useEffect(
    () => () => {
      if (localImage) URL.revokeObjectURL(localImage.url);
    },
    [localImage],
  );
  const image = source ? (
    <img
      src={source}
      alt={
        localImage
          ? `Local comparison reference: ${localImage.name}`
          : `Original native capture: ${sample?.id}`
      }
      className="reference-image"
    />
  ) : null;
  const dimensionalMismatch =
    !localImage && sample && (sample.width !== width || sample.height !== height);
  return (
    <section
      className={`reference-compare${activeMode === 'off' ? ' reference-disabled' : ''}`}
      aria-label={activeMode === 'off' ? 'Application canvas' : 'Native reference comparison'}
    >
      <div className="reference-toolbar">
        <Select
          label="Reference"
          value={sample?.id ?? ''}
          options={[
            { value: '', label: 'Select native reference' },
            ...allChoices.map((item) => ({ value: item.id, label: item.id.replaceAll('-', ' ') })),
          ]}
          onChange={(value) => {
            setSelected(value);
            setLocalImage(undefined);
          }}
        />
        <Select
          label="Comparison"
          value={activeMode}
          options={[
            { value: 'side-by-side', label: 'Side by side' },
            { value: 'overlay', label: 'Overlay' },
            { value: 'difference', label: 'Visual difference' },
          ]}
          onChange={(value) => {
            setLocalMode(value as ComparisonMode);
            onModeChange?.(value as ComparisonMode);
          }}
        />
        {activeMode === 'overlay' && (
          <label className="reference-opacity">
            Reference opacity <output>{opacity}%</output>
            <input
              type="range"
              min="0"
              max="100"
              value={opacity}
              onChange={(event) => setOpacity(Number(event.target.value))}
            />
          </label>
        )}
        <Button size="compact" onClick={() => imageRef.current?.click()}>
          Use local image
        </Button>
        {localImage && (
          <Button size="compact" quiet onClick={() => setLocalImage(undefined)}>
            Clear local image
          </Button>
        )}
        <input
          hidden
          ref={imageRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            if (
              !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
              file.size > 20 * 1024 * 1024
            ) {
              setError('Choose a PNG, JPEG or WebP image up to 20 MB.');
              return;
            }
            setError('');
            setLocalImage({ url: URL.createObjectURL(file), name: file.name });
            event.target.value = '';
          }}
        />
      </div>
      <p className="reference-method">
        {activeMode === 'difference'
          ? 'Visual difference uses browser blend mode. It is not a numeric pixel score or a fidelity pass.'
          : 'Compare native evidence with the current React composition.'}{' '}
        Local images stay in this browser session.
      </p>
      {error && (
        <p role="alert" className="reference-warning">
          {error}
        </p>
      )}
      {dimensionalMismatch && (
        <p className="reference-warning">
          The native image is {sample.width} × {sample.height}; this canvas is {width} × {height}.
          Choose a matching viewport before judging geometry.
        </p>
      )}
      {!localImage &&
        sample &&
        ((theme && sample.appearance !== theme) ||
          (locale && sample.locale !== locale) ||
          (accent && sample.accent !== accent)) && (
          <p className="reference-warning">
            This capture uses {sample.appearance}, {sample.accent}, {sample.locale.toUpperCase()}.
            Match appearance, accent and language before judging fidelity.
          </p>
        )}
      {!source && (
        <div className="reference-missing">
          <strong>No public capture selected</strong>
          <span>
            Some native captures contain machine paths or have no matching image. Choose reviewed
            evidence or a local file.
          </span>
        </div>
      )}
      <div className={`reference-canvases reference-${activeMode}`}>
        <div className="reference-live-panel">
          <div className="reference-canvas-label">Current React composition</div>
          <ScaledStage width={width} height={height}>
            <div className="reference-live-content">{children}</div>
            {activeMode !== 'off' && activeMode !== 'side-by-side' && image && (
              <div
                className="reference-image-layer"
                style={
                  {
                    opacity: activeMode === 'overlay' ? opacity / 100 : 1,
                    mixBlendMode: activeMode === 'difference' ? 'difference' : 'normal',
                  } as CSSProperties
                }
              >
                {image}
              </div>
            )}
          </ScaledStage>
        </div>
        {activeMode === 'side-by-side' && (
          <div>
            <div className="reference-canvas-label">
              {localImage ? 'Local reference · session only' : 'Original native capture'}
            </div>
            <div className="reference-native-panel" style={{ aspectRatio: `${width}/${height}` }}>
              {image}
            </div>
          </div>
        )}
      </div>
      {sample && !localImage && (
        <details className="reference-provenance">
          <summary>Reference provenance</summary>
          <code>{sample.nativeCapture}</code>
          <span>SHA-256 {sample.sha256}</span>
          <span>Baseline 69a17774 · unchanged native PNG · web fidelity not qualified</span>
        </details>
      )}
    </section>
  );
}
