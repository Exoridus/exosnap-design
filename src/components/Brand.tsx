import { useEffect, useState, type Ref } from 'react';
import { useTheme } from '../tokens/theme';
import specification from '../tokens/brand.json';

export type BrandState =
  'idle' | 'brand' | 'recording' | 'processing' | 'paused' | 'saved' | 'warning' | 'error';
const files = import.meta.glob<string>('../../public/assets/brand/marks/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const sources = Object.fromEntries(
  Object.entries(files).map(([path, svg]) => [path.split('/').at(-1)!.replace('.svg', ''), svg]),
);
const roles: Record<string, string> = {
  '#9BD9D2': '--exo-accent',
  '#E0786C': '--exo-error',
  '#E7C875': '--exo-warning',
  '#8FD0AF': '--exo-success',
  '#F1F1EF': '--exo-text',
};
/** RecordingPulse.h: six recording frames, four processing frames, 250ms cadence. */
export const BRAND_FRAME_MS = 250;
export const brandFrameCount = (state: BrandState) =>
  state === 'recording' ? 6 : state === 'processing' ? 4 : 1;
export const brandProfile = (pixels: number) =>
  pixels <= 20 ? 'Small' : pixels <= 48 ? 'Medium' : 'Large';
export function nativeBrandSvg(
  state: BrandState | 'wordmark',
  frame: number,
  appearance: 'dark' | 'light',
  pixels: number,
) {
  const count = state === 'wordmark' ? 1 : brandFrameCount(state);
  const index = Number.isFinite(frame) ? ((Math.trunc(frame) % count) + count) % count : 0;
  const source = sources[count > 1 ? `${state}-f${index}` : state];
  if (!source) throw new Error(`Missing original brand asset: ${state}`);
  const profile = specification.opticalProfiles[brandProfile(pixels)];
  const opacity = Math.min(
    1,
    (appearance === 'dark'
      ? specification.outerRing.darkBaseOpacity
      : specification.outerRing.lightBaseOpacity) * profile.outerOpacityScale,
  );
  // Only bundled, hash-verified original SVG markup enters this renderer. No user markup.
  return source
    .replace(/#(?:9BD9D2|E0786C|E7C875|8FD0AF|F1F1EF)/g, (color) => `var(${roles[color]})`)
    .replaceAll('opacity="0.64"', `opacity="${Number(opacity.toPrecision(6))}"`)
    .replace(
      /(<circle\b[^>]*?stroke-width=")([0-9.]+)(")/g,
      (_, prefix: string, width: string, suffix: string) =>
        `${prefix}${Number((Number(width) * profile.ringStrokeScale).toPrecision(6))}${suffix}`,
    );
}
export function Brand({
  wordmark = true,
  active = false,
  state,
  frame,
  animate = true,
  size = 18,
  typeSize = 16,
  devicePixelRatio,
  spanRef,
}: {
  wordmark?: boolean;
  active?: boolean;
  state?: BrandState;
  frame?: number;
  animate?: boolean;
  size?: number;
  typeSize?: number;
  devicePixelRatio?: number;
  spanRef?: Ref<HTMLSpanElement>;
}) {
  const { theme } = useTheme();
  const kind = state ?? (active ? 'recording' : 'idle');
  const [tick, setTick] = useState(0);
  const [density, setDensity] = useState(() =>
    typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1,
  );
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const resize = () => setDensity(window.devicePixelRatio || 1);
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const changed = () => setReduced(query?.matches ?? false);
    window.addEventListener('resize', resize);
    query?.addEventListener('change', changed);
    return () => {
      window.removeEventListener('resize', resize);
      query?.removeEventListener('change', changed);
    };
  }, []);
  useEffect(() => {
    setTick(0);
    if (!animate || reduced || frame !== undefined || brandFrameCount(kind) === 1) return;
    const timer = window.setInterval(
      () => setTick((value) => (value + 1) % brandFrameCount(kind)),
      BRAND_FRAME_MS,
    );
    return () => window.clearInterval(timer);
  }, [kind, animate, reduced, frame]);
  const pixels = Math.max(1, Math.round(size * (devicePixelRatio ?? density)));
  const height = Math.max(
    1,
    Math.round((typeSize * specification.wordmark.viewBox[3]) / specification.wordmark.emUnits),
  );
  const width = Math.round(height * specification.wordmark.aspect);
  return (
    <span
      ref={spanRef}
      className="exo-brand"
      role="img"
      aria-label="ExoSnap"
      data-mark-state={kind}
      data-mark-frame={frame ?? tick}
    >
      <span
        className="exo-brand-mark"
        aria-hidden="true"
        style={{ width: size, height: size }}
        data-optical-profile={brandProfile(pixels)}
        dangerouslySetInnerHTML={{ __html: nativeBrandSvg(kind, frame ?? tick, theme, pixels) }}
      />
      {wordmark && (
        <span
          className="exo-brand-wordmark"
          aria-hidden="true"
          style={{ width, height }}
          dangerouslySetInnerHTML={{ __html: nativeBrandSvg('wordmark', 0, theme, pixels) }}
        />
      )}
    </span>
  );
}
