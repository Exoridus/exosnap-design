import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Brand, Icon, IconButton } from '../components';
import { StudioEditor } from '../inspector/StudioEditor';
import {
  ThemeProvider,
  defaultGlobals,
  type Accent,
  type Locale,
  type Theme,
} from '../tokens/theme';
import { EnvironmentContext } from './environment';
import { ReferenceCompare, publicSamples } from '../reference/ReferenceCompare';
import { fitScale, normalizeWorkbenchGlobals, type WorkbenchGlobals } from './viewport';
export type { WorkbenchGlobals } from './viewport';
import './workbench.css';
export const DEFAULT_WORKBENCH: WorkbenchGlobals = {
  ...defaultGlobals,
  width: 1280,
  height: 800,
  scale: 'fit',
  edit: false,
  compare: 'off',
};
export function Workbench({
  children,
  storyId = 'windows-application--live',
  globals,
  onGlobalsChange,
  windowSize,
}: {
  children: ReactNode;
  storyId?: string;
  globals?: Partial<WorkbenchGlobals>;
  onGlobalsChange?: (value: Partial<WorkbenchGlobals>) => void;
  windowSize?: [number, number];
}) {
  const [local, setLocal] = useState<WorkbenchGlobals>({
    ...DEFAULT_WORKBENCH,
    ...normalizeWorkbenchGlobals(globals ?? {}, windowSize ? [320, 176] : [860, 700]),
    ...(windowSize ? { width: windowSize[0], height: windowSize[1] } : {}),
  });
  const previousDimensions = useRef([globals?.width, globals?.height]);
  useEffect(() => {
    if (!globals) return;
    const next = normalizeWorkbenchGlobals(globals, windowSize ? [320, 176] : [860, 700]);
    // An auxiliary story owns its initial native dimensions. Subsequent explicit
    // viewport changes from the manager still propagate normally.
    if (windowSize && globals.width === previousDimensions.current[0]) delete next.width;
    if (windowSize && globals.height === previousDimensions.current[1]) delete next.height;
    previousDimensions.current = [globals.width, globals.height];
    setLocal((s) => ({ ...s, ...next }));
  }, [
    globals?.theme,
    globals?.accent,
    globals?.locale,
    globals?.width,
    globals?.height,
    globals?.scale,
    globals?.edit,
    globals?.compare,
  ]);
  const set = (value: Partial<WorkbenchGlobals>) => {
    const next = normalizeWorkbenchGlobals(value, windowSize ? [320, 176] : [860, 700]);
    setLocal((s) => ({ ...s, ...next }));
    onGlobalsChange?.(next);
  };
  const [reference, setReferenceState] = useState({ surface: 'record', scenario: 'ready' });
  const setReference = useCallback((surface: string, scenario: string) => {
    setReferenceState((old) =>
      old.surface === surface && old.scenario === scenario ? old : { surface, scenario },
    );
  }, []);
  const referenceId = publicSamples.find((sample) => {
    const path = sample.nativeCapture;
    const scenario =
      reference.surface === 'edit' && ['ready', 'default'].includes(reference.scenario)
        ? 'edit-default'
        : reference.scenario;
    return (
      (path.startsWith(`application/${reference.surface}/${scenario}_`) ||
        (reference.surface === 'setup' &&
          scenario === 'ready' &&
          path === 'setup/install-dark-1x-de.png') ||
        (reference.surface === 'updater' &&
          scenario === 'running' &&
          path === 'updater/download-dark-1x-de.png')) &&
      sample.appearance === local.theme &&
      sample.accent === local.accent &&
      sample.locale === local.locale &&
      sample.width === local.width &&
      sample.height === local.height
    );
  })?.id;
  const host = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState({ width: 1200, height: 800 });
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      const next = {
        width: Math.max(100, element.clientWidth - 48),
        height: Math.max(80, window.innerHeight - bounds.top - 110),
      };
      setAvailable((old) => (old.width === next.width && old.height === next.height ? old : next));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [local.edit, local.compare]);
  const scale =
    local.scale === 'fit'
      ? fitScale(local.width, local.height, available.width, available.height)
      : Number(local.scale) / 100;
  const dimensions = [local.width, local.height];
  const onResize = (event: React.PointerEvent) => {
    event.preventDefault();
    const start = { x: event.clientX, y: event.clientY, width: local.width, height: local.height };
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent) => {
      set({
        width: Math.round(
          Math.max(
            windowSize ? 320 : 860,
            Math.min(2560, start.width + (e.clientX - start.x) / scale),
          ),
        ),
        height: Math.round(
          Math.max(
            windowSize ? 176 : 700,
            Math.min(1800, start.height + (e.clientY - start.y) / scale),
          ),
        ),
      });
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
  };
  return (
    <ThemeProvider {...local}>
      <EnvironmentContext.Provider
        value={{
          setGlobals: (v) => set(v),
          setViewport: (width, height) => set({ width, height }),
          setReference,
        }}
      >
        <main className="workbench">
          <h1 className="workbench-title">ExoSnap Design Studio</h1>
          <header className="workbench-toolbar">
            <div className="workbench-brand">
              <Brand />
              <span>Design</span>
              <small>0.11 reference</small>
            </div>
            <div className="workbench-config">
              <label title="Theme">
                <Icon name="swatch" size={14} />
                <select
                  aria-label="Studio theme"
                  value={local.theme}
                  onChange={(e) => set({ theme: e.target.value as Theme })}
                >
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </select>
              </label>
              <label title="Accent">
                <i style={{ background: 'var(--exo-accent)' }} />
                <select
                  aria-label="Studio accent"
                  value={local.accent}
                  onChange={(e) => set({ accent: e.target.value as Accent })}
                >
                  {['aqua', 'sky', 'violet', 'magenta'].map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <label>
                <select
                  aria-label="Studio locale"
                  value={local.locale}
                  onChange={(e) => set({ locale: e.target.value as Locale })}
                >
                  <option value="de">DE</option>
                  <option value="en">EN</option>
                </select>
              </label>
              <span className="workbench-divider" />
              <label>
                <input
                  aria-label="Window width"
                  type="number"
                  min={windowSize ? 320 : 860}
                  max={2560}
                  value={local.width}
                  onChange={(e) =>
                    set({
                      width: Math.max(
                        windowSize ? 320 : 860,
                        Math.min(2560, Number(e.target.value) || 860),
                      ),
                    })
                  }
                />
                <span>×</span>
                <input
                  aria-label="Window height"
                  type="number"
                  min={windowSize ? 176 : 700}
                  max={1800}
                  value={local.height}
                  onChange={(e) =>
                    set({
                      height: Math.max(
                        windowSize ? 176 : 700,
                        Math.min(1800, Number(e.target.value) || 700),
                      ),
                    })
                  }
                />
              </label>
              <select
                aria-label="Window preset"
                value=""
                onChange={(e) => {
                  const [width, height] = e.target.value.split('×').map(Number);
                  if (width && height) set({ width, height });
                }}
              >
                <option value="" disabled>
                  Presets
                </option>
                {['860×700', '1000×720', '1280×800', '1440×900', '1920×1080'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <span className="workbench-divider" />
              <select
                aria-label="Preview scale"
                value={local.scale}
                onChange={(e) => set({ scale: e.target.value })}
              >
                <option value="fit">Fit</option>
                {['50', '75', '100', '125'].map((s) => (
                  <option key={s} value={s}>
                    {s}%
                  </option>
                ))}
              </select>
              <select
                aria-label="Reference comparison"
                value={local.compare}
                onChange={(event) =>
                  set({ compare: event.target.value as WorkbenchGlobals['compare'] })
                }
              >
                <option value="off">Reference off</option>
                <option value="side-by-side">Side by side</option>
                <option value="overlay">Overlay</option>
                <option value="difference">Difference</option>
              </select>
              <button
                type="button"
                className="workbench-edit"
                aria-pressed={local.edit}
                onClick={() => set({ edit: !local.edit })}
              >
                <Icon name={local.edit ? 'pointer' : 'eye'} size={14} />
                {local.edit ? 'Edit design' : 'Preview'}
              </button>
            </div>
          </header>
          <StudioEditor
            storyId={storyId}
            globals={{
              theme: local.theme,
              accent: local.accent,
              locale: local.locale,
              width: local.width,
              height: local.height,
            }}
            onGlobalsChange={(g) => set({ ...g, accent: g.accent as Accent })}
            enabled={local.edit}
            onEnabledChange={(edit) => set({ edit })}
          >
            <div className="workbench-stage" ref={host}>
              <div className="viewport-label">
                <span>{local.edit ? 'DESIGN EXPERIMENT' : 'LIVE APPLICATION'}</span>
                <span>
                  {dimensions.join(' × ')} px · {Math.round(scale * 100)}%
                </span>
              </div>
              <div
                className={local.compare === 'off' ? 'viewport-footprint' : 'viewport-comparison'}
                style={
                  local.compare === 'off'
                    ? { width: local.width * scale, height: local.height * scale }
                    : { width: '100%' }
                }
              >
                <ReferenceCompare
                  referenceId={referenceId}
                  mode={local.compare}
                  onModeChange={(compare) => set({ compare })}
                  theme={local.theme}
                  accent={local.accent}
                  locale={local.locale}
                  width={local.width}
                  height={local.height}
                >
                  <div
                    className="desktop-viewport"
                    data-testid="desktop-viewport"
                    style={{ width: local.width, height: local.height }}
                  >
                    {children}
                    {local.compare === 'off' && (
                      <button
                        className="viewport-resize"
                        type="button"
                        aria-label="Resize application window"
                        title="Drag to resize, or use arrow keys. Shift changes ten pixels."
                        onPointerDown={onResize}
                        onKeyDown={(event) => {
                          if (
                            !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
                          )
                            return;
                          event.preventDefault();
                          const step = event.shiftKey ? 10 : 1;
                          set({
                            width:
                              local.width +
                              (event.key === 'ArrowLeft'
                                ? -step
                                : event.key === 'ArrowRight'
                                  ? step
                                  : 0),
                            height:
                              local.height +
                              (event.key === 'ArrowUp'
                                ? -step
                                : event.key === 'ArrowDown'
                                  ? step
                                  : 0),
                          });
                        }}
                      >
                        <Icon name="grip" size={14} />
                      </button>
                    )}
                  </div>
                </ReferenceCompare>
              </div>
              <div className="viewport-caption">
                <span>
                  {local.edit
                    ? 'Select a layer to adjust its design. Preview restores application interaction.'
                    : 'Interactive simulation · native QML baseline · synthetic media'}
                </span>
                <IconButton
                  icon="refresh"
                  label="Restore default window size"
                  size="compact"
                  quiet
                  onClick={() =>
                    set({
                      width: windowSize?.[0] ?? 1280,
                      height: windowSize?.[1] ?? 800,
                      scale: 'fit',
                    })
                  }
                />
              </div>
            </div>
          </StudioEditor>
        </main>
      </EnvironmentContext.Provider>
    </ThemeProvider>
  );
}
