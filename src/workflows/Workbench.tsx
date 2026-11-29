import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Brand, Icon, IconButton } from '../components';
import { StudioEditor } from '../inspector/StudioEditor';
import type {
  DesignComposition,
  DesignDocument,
  DesignScene,
  DocumentRestoreOptions,
  WorkspaceMode,
} from '../inspector/types';
import {
  compositionKind,
  compositionScene,
  compositionMinimum,
  WORKSHOP_SCENE,
  WORKSHOP_STORY,
} from '../inspector/composition';
import { CompositionWorkshop } from '../experiments/CompositionWorkshop';
import { ScenarioComposition, productSurfaces } from './ScenarioComposition';
import { localPresets } from '../reference/scenarioSupport';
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
  navigation = false,
  initialScene = { surface: 'record', scenario: 'ready' },
}: {
  children: ReactNode;
  storyId?: string;
  globals?: Partial<WorkbenchGlobals>;
  onGlobalsChange?: (value: Partial<WorkbenchGlobals>) => void;
  windowSize?: [number, number];
  navigation?: boolean;
  initialScene?: DesignScene;
}) {
  const [workspace, setWorkspaceState] = useState<WorkspaceMode>(() =>
    storyId.startsWith('design-lab-') ||
    globals?.edit === true ||
    String(globals?.edit) === 'true' ||
    window.location.hash.startsWith('#design=')
      ? 'lab'
      : 'current',
  );
  const workspaceRef = useRef(workspace);
  workspaceRef.current = workspace;
  const initialComposition: DesignComposition =
    storyId === WORKSHOP_STORY ? 'workshop' : navigation ? 'product' : 'custom';
  const [composition, setComposition] = useState<DesignComposition>(initialComposition);
  const compositionRef = useRef(composition);
  compositionRef.current = composition;
  const [reference, setReferenceState] = useState<DesignScene>(
    initialComposition === 'workshop' ? WORKSHOP_SCENE : initialScene,
  );
  const referenceRef = useRef(reference);
  referenceRef.current = reference;
  const [runtimeRevision, setRuntimeRevision] = useState(0);
  const runtimeRevisionRef = useRef(0);
  const [sceneRequest, setSceneRequest] = useState<{
    composition: DesignComposition;
    scene: DesignScene;
    revision: number;
  }>();
  const minimum = compositionMinimum(composition, reference, !!windowSize);
  const [local, setLocal] = useState<WorkbenchGlobals>({
    ...DEFAULT_WORKBENCH,
    ...normalizeWorkbenchGlobals(globals ?? {}, minimum),
    ...(windowSize ? { width: windowSize[0], height: windowSize[1] } : {}),
  });
  const localRef = useRef(local);
  localRef.current = local;
  const currentSnapshot = useRef({ globals: local, scene: reference, composition });
  const restoreView = useCallback(
    (
      next: {
        scene: DesignScene;
        composition: DesignComposition;
        globals?: Partial<WorkbenchGlobals>;
      },
      resetRuntime = true,
    ) => {
      const scene = next.composition === 'workshop' ? WORKSHOP_SCENE : next.scene;
      const minimum = compositionMinimum(next.composition, scene, !!windowSize);
      compositionRef.current = next.composition;
      referenceRef.current = scene;
      setComposition(next.composition);
      setReferenceState(scene);
      if (next.globals) {
        const normalized = normalizeWorkbenchGlobals(next.globals, minimum);
        localRef.current = { ...localRef.current, ...normalized };
        setLocal(localRef.current);
        onGlobalsChange?.(normalized);
      }
      if (resetRuntime) {
        // Explicit restore and workspace boundaries own this epoch. Live setReference
        // updates never increment it, so accepted Record/source actions keep running.
        const revision = ++runtimeRevisionRef.current;
        setRuntimeRevision(revision);
        setSceneRequest(
          next.composition === 'custom'
            ? undefined
            : {
                composition: next.composition,
                scene,
                revision,
              },
        );
      }
    },
    [onGlobalsChange, windowSize],
  );
  const setWorkspace = useCallback(
    (next: WorkspaceMode) => {
      if (next === workspaceRef.current) return;
      if (workspaceRef.current === 'current')
        currentSnapshot.current = {
          globals: localRef.current,
          scene: referenceRef.current,
          composition: compositionRef.current,
        };
      workspaceRef.current = next;
      setWorkspaceState(next);
      if (next === 'current') {
        if (window.location.hash.startsWith('#design=')) {
          const url = new URL(window.location.href);
          url.hash = '';
          window.history.replaceState(null, '', url);
        }
        const snapshot = currentSnapshot.current;
        restoreView({ ...snapshot, globals: { ...snapshot.globals, edit: false } });
      } else {
        // Seed the new workspace from the live scene, including a paused Recorder,
        // before StudioEditor optionally restores an existing draft or Target.
        restoreView({ scene: referenceRef.current, composition: compositionRef.current });
      }
    },
    [restoreView],
  );
  const restoreDocument = useCallback(
    (document: DesignDocument, options?: DocumentRestoreOptions) => {
      restoreView(
        {
          composition: compositionKind(document),
          scene: compositionScene(document) ?? referenceRef.current,
          globals: { ...document.globals, accent: document.globals.accent as Accent },
        },
        options?.resetRuntime !== false,
      );
    },
    [restoreView],
  );
  const restoreScene = useCallback(
    (scene: DesignScene, globals?: Partial<WorkbenchGlobals>) => {
      if (!productSurfaces.some((item) => item.id === scene.surface)) return;
      restoreView({ composition: 'product', scene, globals });
    },
    [restoreView],
  );
  const previousInitialScene = useRef({ ...initialScene });
  useEffect(() => {
    const previous = previousInitialScene.current;
    previousInitialScene.current = { ...initialScene };
    if (
      storyId === WORKSHOP_STORY ||
      (previous.surface === initialScene.surface && previous.scenario === initialScene.scenario) ||
      !productSurfaces.some((item) => item.id === initialScene.surface)
    )
      return;
    // Storybook Controls remain an explicit input even after a saved design was
    // replayed. They never replace a different Lab/Target document in progress.
    currentSnapshot.current = {
      ...currentSnapshot.current,
      scene: initialScene,
      composition: 'product',
    };
    if (workspaceRef.current === 'current')
      restoreView({ scene: initialScene, composition: 'product' });
  }, [initialScene.surface, initialScene.scenario, storyId, restoreView]);
  const previousDimensions = useRef([globals?.width, globals?.height]);
  useEffect(() => {
    if (!globals) return;
    const next = normalizeWorkbenchGlobals(globals, minimum);
    // An auxiliary story owns its initial native dimensions. Subsequent explicit
    // viewport changes from the manager still propagate normally.
    if (windowSize && globals.width === previousDimensions.current[0]) delete next.width;
    if (windowSize && globals.height === previousDimensions.current[1]) delete next.height;
    previousDimensions.current = [globals.width, globals.height];
    localRef.current = { ...localRef.current, ...next };
    setLocal(localRef.current);
    if (next.edit === true && workspaceRef.current === 'current') setWorkspace('lab');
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
    const next = normalizeWorkbenchGlobals(
      value,
      compositionMinimum(compositionRef.current, referenceRef.current, !!windowSize),
    );
    if (next.edit === true && workspaceRef.current === 'current') setWorkspace('lab');
    localRef.current = { ...localRef.current, ...next };
    setLocal(localRef.current);
    onGlobalsChange?.(next);
  };
  const setReference = useCallback(
    (surface: string, scenario: string) => {
      if (runtimeRevisionRef.current !== runtimeRevision) return;
      const next = { surface, scenario };
      referenceRef.current = next;
      setReferenceState((old) =>
        old.surface === surface && old.scenario === scenario ? old : next,
      );
      const kind =
        surface === 'workshop'
          ? 'workshop'
          : productSurfaces.some((item) => item.id === surface)
            ? 'product'
            : 'custom';
      compositionRef.current = kind;
      setComposition(kind);
    },
    [runtimeRevision],
  );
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
  }, [local.edit, local.compare, workspace]);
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
          Math.max(minimum[0], Math.min(4096, start.width + (e.clientX - start.x) / scale)),
        ),
        height: Math.round(
          Math.max(minimum[1], Math.min(4096, start.height + (e.clientY - start.y) / scale)),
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
          scene: sceneRequest
            ? { ...sceneRequest.scene, revision: sceneRequest.revision }
            : undefined,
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
              <small>0.11.0 · released</small>
            </div>
            <div className="workbench-config">
              {navigation && (
                <>
                  <select
                    aria-label="Product surface"
                    value={reference.surface}
                    onChange={(event) => {
                      const definition = productSurfaces.find(
                        (item) => item.id === event.target.value,
                      );
                      if (!definition) return;
                      restoreScene(
                        { surface: definition.id, scenario: definition.scenario },
                        {
                          width: definition.viewport[0],
                          height: definition.viewport[1],
                          scale: 'fit',
                        },
                      );
                    }}
                  >
                    {composition === 'workshop' && (
                      <option value="workshop">Composition workshop</option>
                    )}
                    {['Application', 'Installer', 'Overlays'].map((group) => (
                      <optgroup key={group} label={group}>
                        {productSurfaces
                          .filter((item) => item.group === group)
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.label}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                  <select
                    aria-label="Product scenario"
                    value={reference.scenario}
                    onChange={(event) =>
                      restoreScene({ surface: reference.surface, scenario: event.target.value })
                    }
                  >
                    {!localPresets.some(
                      (item) =>
                        item.surface === reference.surface && item.scenario === reference.scenario,
                    ) && <option value={reference.scenario}>{reference.scenario}</option>}
                    {localPresets
                      .filter((item) => item.surface === reference.surface)
                      .filter(
                        (item, index, all) =>
                          all.findIndex((candidate) => candidate.scenario === item.scenario) ===
                          index,
                      )
                      .map((item) => (
                        <option key={item.id} value={item.scenario}>
                          {item.label}
                        </option>
                      ))}
                  </select>
                  <span className="workbench-divider" />
                </>
              )}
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
                  min={minimum[0]}
                  max={4096}
                  value={local.width}
                  onChange={(e) =>
                    set({
                      width: Math.max(minimum[0], Math.min(4096, Number(e.target.value) || 860)),
                    })
                  }
                />
                <span>×</span>
                <input
                  aria-label="Window height"
                  type="number"
                  min={minimum[1]}
                  max={4096}
                  value={local.height}
                  onChange={(e) =>
                    set({
                      height: Math.max(minimum[1], Math.min(4096, Number(e.target.value) || 700)),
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
                onClick={() => {
                  if (workspace !== 'lab') setWorkspace('lab');
                  set({ edit: !local.edit });
                }}
              >
                <Icon name={local.edit ? 'pointer' : 'eye'} size={14} />
                {local.edit ? 'Edit design' : 'Preview'}
              </button>
            </div>
          </header>
          <StudioEditor
            storyId={storyId}
            workspace={workspace}
            onWorkspaceChange={setWorkspace}
            scene={reference}
            composition={composition}
            onRestoreDocument={restoreDocument}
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
                <span>
                  {workspace === 'current'
                    ? 'CURRENT · RELEASED PRODUCT'
                    : workspace === 'targets'
                      ? 'SAVED TARGET'
                      : 'DESIGN LAB'}
                </span>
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
                    <Fragment key={runtimeRevision}>
                      {workspace === 'current' && !navigation ? (
                        children
                      ) : sceneRequest?.composition === 'workshop' ? (
                        <CompositionWorkshop />
                      ) : sceneRequest?.composition === 'product' ? (
                        <ScenarioComposition scene={sceneRequest.scene} />
                      ) : (
                        children
                      )}
                    </Fragment>
                    {local.compare === 'off' && (
                      <button
                        className="viewport-resize"
                        data-capture-exclude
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
                  {workspace === 'current'
                    ? 'Released product baseline · interactive simulation · Open in Lab to explore a design.'
                    : local.edit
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
