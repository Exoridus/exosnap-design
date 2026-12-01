import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { DesignContext, type RegisteredElement } from './context';
import {
  BASELINE,
  createDocument,
  cssSuggestions,
  decodeShare,
  encodeShare,
  parseDocument,
  TOKEN_NAMES,
  validStyleValue,
} from './format';
import { History } from './history';
import { canRestoreDocument, withComposition } from './composition';
import { resizeBox, snapValue } from './snapping';
import {
  discardDraft,
  listExperiments,
  loadDraft,
  readDraft,
  saveDraft,
  saveExperiment,
  type SavedExperiment,
} from './persistence';
import type {
  AddedElement,
  DesignDocument,
  DesignComposition,
  DocumentRestoreOptions,
  DesignScene,
  EditableMetadata,
  ElementOverride,
  WorkspaceMode,
} from './types';
import {
  canMoveAdded,
  duplicateAdded,
  migrateDocument,
  moveAdded,
  portableDocument,
  snapshotDocument,
  uniqueDocumentName,
} from './document';
import { capturePNG, downloadBlob } from './capture';
import { tsxSuggestions } from './tsx';
import { nativeHandoff } from './nativeHandoff';
import { useStudioPanels } from './useStudioPanels';
import {
  deleteTarget,
  listTargets,
  saveTarget,
  setTargetStatus,
  type SavedTarget,
} from '../targets/persistence';
import { ToolbarPopover } from './ToolbarPopover';
import './inspector.css';
import { PropertyInput } from './PropertyInput';
import {
  appliedComponentProps,
  isEditableComponent,
  validateComponentProps,
} from './componentProps';
import type { InspectorAction } from '../addons/events';
import {
  COMPONENT_STYLE_SELECTORS,
  defaultStyleTarget,
  hasComponentStyleTarget,
  isFrameProperty,
} from './componentStyles';
export { useDesign } from './context';
export interface StudioEditorProps {
  children: ReactNode;
  storyId: string;
  globals?: Partial<DesignDocument['globals']> | Record<string, unknown>;
  onGlobalsChange?: (globals: DesignDocument['globals']) => void;
  enabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
  workspace?: WorkspaceMode;
  onWorkspaceChange?: (workspace: WorkspaceMode) => void;
  scene?: DesignScene;
  composition?: DesignComposition;
  /** Changes only for explicit Studio appearance/size controls, never application callbacks. */
  viewRevision?: number;
  onRestoreDocument?: (document: DesignDocument, options?: DocumentRestoreOptions) => void;
  onSceneChange?: (scene: DesignScene) => void;
  toolbarBrand?: ReactNode;
  toolbarNavigation?: ReactNode;
  toolbarView?: ReactNode;
}
const groups: Record<string, string[]> = {
  Size: ['width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight'],
  Layout: [
    'display',
    'flexDirection',
    'flexWrap',
    'flexGrow',
    'flexShrink',
    'flexBasis',
    'alignItems',
    'alignSelf',
    'alignContent',
    'justifyContent',
    'justifySelf',
    'order',
    'gridTemplateColumns',
    'gridTemplateRows',
    'gridColumn',
    'gridRow',
  ],
  Spacing: [
    'padding',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'margin',
    'marginTop',
    'marginRight',
    'marginBottom',
    'marginLeft',
    'gap',
    'rowGap',
    'columnGap',
  ],
  Typography: [
    'fontSize',
    'fontWeight',
    'fontFamily',
    'lineHeight',
    'letterSpacing',
    'textAlign',
    'textTransform',
    'whiteSpace',
    'overflowWrap',
    'wordBreak',
    'textOverflow',
  ],
  Appearance: [
    'color',
    'backgroundColor',
    'borderWidth',
    'borderStyle',
    'borderColor',
    'borderRadius',
    'opacity',
    'overflow',
  ],
};
const choices: Record<string, string[]> = {
  display: ['flex', 'grid', 'block', 'inline-flex', 'inline-block'],
  flexDirection: ['row', 'column', 'row-reverse', 'column-reverse'],
  flexWrap: ['nowrap', 'wrap', 'wrap-reverse'],
  alignItems: ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'],
  alignSelf: ['auto', 'stretch', 'flex-start', 'center', 'flex-end'],
  alignContent: ['stretch', 'flex-start', 'center', 'flex-end', 'space-between', 'space-around'],
  justifyContent: [
    'flex-start',
    'center',
    'flex-end',
    'space-between',
    'space-around',
    'space-evenly',
  ],
  justifySelf: ['auto', 'start', 'center', 'end', 'stretch'],
  textAlign: ['left', 'center', 'right'],
  textTransform: ['none', 'uppercase', 'lowercase', 'capitalize'],
  whiteSpace: ['normal', 'nowrap', 'pre', 'pre-wrap', 'pre-line', 'break-spaces'],
  overflowWrap: ['normal', 'break-word', 'anywhere'],
  wordBreak: ['normal', 'break-all', 'keep-all'],
  textOverflow: ['clip', 'ellipsis'],
  borderStyle: ['none', 'solid', 'dashed', 'dotted'],
  overflow: ['visible', 'hidden', 'auto', 'scroll'],
};
const label = (key: string) =>
  key.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase());
const numeric = (value: string) => (/^-?\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : value);
function download(name: string, text: string, type: string) {
  downloadBlob(new Blob([text], { type }), name);
}

export function StudioEditor({
  children,
  storyId,
  globals = {},
  onGlobalsChange,
  enabled: controlled,
  onEnabledChange,
  workspace,
  onWorkspaceChange,
  scene,
  composition,
  viewRevision,
  onRestoreDocument,
  onSceneChange,
  toolbarBrand,
  toolbarNavigation,
  toolbarView,
}: StudioEditorProps) {
  const [localEnabled, setLocalEnabled] = useState(false);
  const mode = workspace ?? 'lab';
  const previousMode = useRef(mode);
  const [document, setDocument] = useState(() => createDocument(storyId, globals));
  const history = useRef(new History(document));
  const [selected, select] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [registry, setRegistry] = useState(new Map<string, RegisteredElement>());
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('Draft');
  const [savedJSON, setSavedJSON] = useState('');
  const [experiments, setExperiments] = useState<SavedExperiment[]>([]);
  const [targets, setTargets] = useState<SavedTarget[]>([]);
  const [targetId, setTargetId] = useState('');
  const targetDocument = targets.find((item) => item.id === targetId)?.document;
  const [hasDraft, setHasDraft] = useState(false);
  const [pendingLegacy, setPendingLegacy] = useState<DesignDocument | null>(null);
  const [draftRecovery, setDraftRecovery] = useState('');
  const [retryingDraft, setRetryingDraft] = useState(false);
  const protectedDraft = useRef(false);
  const legacyDraft = useRef<DesignDocument | null>(null);
  const enabled = mode === 'lab' && ready && !pendingLegacy && (controlled ?? localEnabled);
  const panels = useStudioPanels(selected, enabled);
  const collapsePanel = (panel: 'layers' | 'inspector') => {
    panels.toggle(panel, false);
    surface.current
      ?.closest('.studio-editor')
      ?.querySelector<HTMLButtonElement>('button[aria-label="View settings"]')
      ?.focus();
  };
  const [capturing, setCapturing] = useState(false);
  const [gesturing, setGesturing] = useState(false);
  const activeGesture = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!enabled) activeGesture.current?.();
  }, [enabled]);
  useEffect(() => () => activeGesture.current?.(), [storyId]);
  const [cssText, setCSSText] = useState('');
  const autosaveSuppressed = useRef(false);
  const appliedForTransition = useRef(false);
  const draftLoadRevision = useRef(0);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (
      !/^(?:PNG copied|PNG exported|Clipboard unavailable\. PNG downloaded|Share link copied\.|Named experiment saved|Target saved|Target removed|Target marked|TSX exported|Draft duplicated|CSS declarations applied)/.test(
        message,
      )
    )
      return;
    const timer = setTimeout(() => setMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const closeImport = () => {
    setShowImport(false);
    setMessage('');
  };
  const importPanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showImport) return;
    const previous = window.document.activeElement;
    importPanel.current?.querySelector('textarea')?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [showImport]);
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({});
  const [rects, setRects] = useState<{ selected?: DOMRect; hovered?: DOMRect; frame?: DOMRect }>(
    {},
  );
  const surface = useRef<HTMLDivElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const dragLayer = useRef<string | null>(null);
  const current = useRef(document);
  current.current = document;
  const registryRef = useRef(registry);
  registryRef.current = registry;
  const globalsRef = useRef(globals);
  globalsRef.current = globals;
  const globalsCallback = useRef(onGlobalsChange);
  globalsCallback.current = onGlobalsChange;
  const sceneCallback = useRef(onSceneChange);
  sceneCallback.current = onSceneChange;
  const restoreCallback = useRef(onRestoreDocument);
  restoreCallback.current = onRestoreDocument;
  const compositionRef = useRef(composition);
  compositionRef.current = composition;
  const restore = useCallback((next: DesignDocument, options?: DocumentRestoreOptions) => {
    if (restoreCallback.current) restoreCallback.current(next, options);
    else {
      globalsCallback.current?.(next.globals);
      if (next.scene) sceneCallback.current?.(next.scene);
    }
  }, []);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const setEnabled = (value: boolean) => {
    if (!value) activeGesture.current?.();
    if (value && mode !== 'lab') onWorkspaceChange?.('lab');
    setLocalEnabled(value);
    onEnabledChange?.(value);
  };
  const register = useCallback((metadata: EditableMetadata, element: HTMLElement) => {
    setRegistry((old) => {
      const next = new Map(old);
      next.set(metadata.id, { ...metadata, element });
      return next;
    });
    return () =>
      setRegistry((old) => {
        if (old.get(metadata.id)?.element !== element) return old;
        const next = new Map(old);
        next.delete(metadata.id);
        return next;
      });
  }, []);
  const snapshot = useCallback(
    (doc: DesignDocument) =>
      snapshotDocument(
        { ...doc, globals: createDocument(doc.storyId, globalsRef.current).globals },
        registryRef.current.values(),
        sceneRef.current,
        compositionRef.current,
      ),
    [],
  );
  const change = useCallback(
    (update: (doc: DesignDocument) => DesignDocument) => {
      const updated = update(current.current);
      if (JSON.stringify(updated) === JSON.stringify(current.current)) return;
      draftLoadRevision.current++;
      autosaveSuppressed.current = false;
      legacyDraft.current = null;
      setPendingLegacy(null);
      const next = snapshot(updated);
      if (next.target) next.target = { status: 'proposed' };
      history.current.set(next);
      current.current = next;
      setDocument(next);
      setHasDraft(true);
      setMessage('');
    },
    [snapshot],
  );
  const patch = useCallback(
    (id: string, override: ElementOverride) =>
      change((doc) => ({
        ...doc,
        overrides: {
          ...doc.overrides,
          [id]: {
            ...doc.overrides[id],
            ...(override.style && hasComponentStyleTarget(registry.get(id)?.component)
              ? {
                  component: registry.get(id)!.component as ElementOverride['component'],
                  styleTarget: defaultStyleTarget(doc.overrides[id]),
                }
              : {}),
            ...override,
            ...(override.style
              ? { style: { ...doc.overrides[id]?.style, ...override.style } }
              : {}),
          },
        },
      })),
    [change, registry],
  );
  const apply = useCallback(
    (input: DesignDocument, restoreView = true, cancelHydration = true) => {
      if (cancelHydration) draftLoadRevision.current++;
      const next = withComposition(input);
      if (next.baseline !== BASELINE) {
        autosaveSuppressed.current = true;
        if (restoreView && modeRef.current !== 'lab') appliedForTransition.current = true;
        setPendingLegacy(next);
        setMessage('');
        return;
      }
      legacyDraft.current = null;
      setPendingLegacy(null);
      autosaveSuppressed.current = false;
      if (restoreView && modeRef.current !== 'lab') appliedForTransition.current = true;
      history.current = new History(next);
      current.current = next;
      setDocument(next);
      setHasDraft(true);
      select(null);
      if (restoreView) restore(next);
    },
    [restore],
  );
  useEffect(() => {
    let canceled = false;
    setReady(false);
    setStatus('Loading saved draft…');
    select(null);
    legacyDraft.current = null;
    setPendingLegacy(null);
    setDraftRecovery('');
    protectedDraft.current = false;
    setSavedJSON('');
    setMessage('');
    autosaveSuppressed.current = false;
    appliedForTransition.current = false;
    const initial = withComposition(
      createDocument(storyId, globals),
      sceneRef.current,
      compositionRef.current,
    );
    const loadRevision = ++draftLoadRevision.current;
    setHasDraft(false);
    history.current = new History(initial);
    current.current = initial;
    setDocument(initial);
    const shared = window.location.hash.startsWith('#design=') ? window.location.hash : '';
    let sharedLoaded = false;
    if (shared) {
      try {
        const doc = decodeShare(shared);
        if (canRestoreDocument(doc, storyId)) {
          apply(doc);
          sharedLoaded = true;
          onWorkspaceChange?.('lab');
          if (doc.baseline === BASELINE) setHasDraft(true);
        }
      } catch (error) {
        setMessage(String(error));
      }
    }
    Promise.allSettled([loadDraft(storyId), listExperiments(), listTargets()])
      .then(([draftResult, experimentsResult, targetsResult]) => {
        if (canceled) return;
        if (experimentsResult.status === 'fulfilled') setExperiments(experimentsResult.value);
        if (targetsResult.status === 'fulfilled') setTargets(targetsResult.value);
        const draft = draftResult.status === 'fulfilled' ? draftResult.value : undefined;
        if (
          [draftResult, experimentsResult, targetsResult].some(
            (result) => result.status === 'rejected',
          )
        )
          setStatus('Some local work is unavailable');
        if (draftResult.status === 'rejected' || (draft && !canRestoreDocument(draft, storyId))) {
          protectedDraft.current = true;
          setHasDraft(true);
          setDraftRecovery(
            draftResult.status === 'rejected'
              ? String(
                  draftResult.reason instanceof Error
                    ? draftResult.reason.message
                    : draftResult.reason,
                )
              : 'This saved draft belongs to an unavailable composition.',
          );
          setStatus('Saved draft unavailable · autosave paused');
          return;
        }
        if (draft && !sharedLoaded && loadRevision === draftLoadRevision.current) {
          setHasDraft(true);
          if (draft.baseline !== BASELINE) {
            // Merely visiting Current must neither open nor migrate a saved Lab draft.
            legacyDraft.current = draft;
            autosaveSuppressed.current = true;
            if (modeRef.current === 'lab') apply(draft, true, false);
          } else {
            apply(draft, modeRef.current === 'lab', false);
          }
        } else if (!draft && !sharedLoaded && loadRevision === draftLoadRevision.current) {
          const next = snapshotDocument(current.current, registryRef.current.values());
          history.current = new History(next);
          current.current = next;
          setDocument(next);
        }
      })
      .catch(() => {
        if (!canceled) setStatus('Storage unavailable');
      })
      .finally(() => {
        if (!canceled) setReady(true);
      });
    return () => {
      canceled = true;
    };
    // Story identity owns hydration; changing theme must not discard edits.
  }, [storyId, apply]);
  const appliedViewRevision = useRef(viewRevision);
  useEffect(() => {
    const explicitViewChange =
      viewRevision !== undefined && viewRevision !== appliedViewRevision.current;
    appliedViewRevision.current = viewRevision;
    if (!ready || mode !== 'lab' || previousMode.current !== mode || pendingLegacy) return;
    if (!explicitViewChange && (viewRevision !== undefined || !ready)) return;
    const incoming = createDocument(storyId, globals).globals;
    change((doc) => ({ ...doc, globals: incoming }));
  }, [
    globals.theme,
    globals.accent,
    globals.locale,
    globals.width,
    globals.height,
    ready,
    storyId,
    mode,
    pendingLegacy,
    viewRevision,
    change,
  ]);
  useEffect(() => {
    if (
      !ready ||
      gesturing ||
      mode !== 'lab' ||
      pendingLegacy ||
      autosaveSuppressed.current ||
      protectedDraft.current
    )
      return;
    if (!document.name.trim()) {
      setStatus('Enter an experiment name');
      return;
    }
    setStatus('Saving draft…');
    let canceled = false;
    const timer = setTimeout(
      () =>
        Promise.resolve()
          .then(() => saveDraft(document, storyId))
          .then(() => {
            if (canceled) return;
            setStatus('Draft autosaved');
            setHasDraft(true);
          })
          .catch((error: unknown) => {
            if (!canceled)
              setStatus(
                `Draft not saved: ${error instanceof Error ? error.message : 'storage unavailable'}`,
              );
          }),
      450,
    );
    return () => {
      canceled = true;
      clearTimeout(timer);
    };
  }, [document, ready, gesturing, mode, pendingLegacy, draftRecovery, storyId]);
  useEffect(() => {
    if (previousMode.current === mode) return;
    previousMode.current = mode;
    select(null);
    setHovered(null);
    setMessage('');
    if (mode === 'lab') {
      if (appliedForTransition.current) appliedForTransition.current = false;
      else if (legacyDraft.current) apply(legacyDraft.current);
      else if (hasDraft) {
        setPendingLegacy(null);
        restore(current.current);
      } else {
        const next = snapshot(createDocument(storyId, globals));
        apply(next, false, false);
      }
    } else {
      setPendingLegacy(null);
      if (mode === 'targets' && targetDocument) restore(targetDocument);
    }
  }, [mode, apply, restore, hasDraft, targetDocument, storyId, globals, snapshot]);
  const baselineDocument = withComposition(createDocument(storyId, globals), scene, composition);
  const activeDocument =
    mode === 'current'
      ? baselineDocument
      : mode === 'targets'
        ? (targetDocument ?? baselineDocument)
        : document;
  const exportDocument = () =>
    mode === 'current'
      ? portableDocument(
          activeDocument,
          registry.values(),
          sceneRef.current,
          compositionRef.current,
        )
      : parseDocument(JSON.stringify(activeDocument));
  const exportPNG = async (selection = false, copy = false) => {
    const element =
      selection && selected
        ? registry.get(selected)?.element
        : (surface.current?.querySelector<HTMLElement>('[data-testid="desktop-viewport"]') ??
          surface.current?.firstElementChild);
    if (!(element instanceof HTMLElement)) {
      setMessage('Choose a visible component before exporting.');
      return;
    }
    setCapturing(true);
    setMessage('Rendering PNG at logical dimensions…');
    try {
      const result = await capturePNG(element);
      const name = `${activeDocument.name.replace(/[^a-z0-9-]/gi, '-')}${selection ? '-component' : '-application'}.png`;
      if (copy && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': result.blob })]);
          setMessage(`PNG copied · ${result.width} × ${result.height} px.`);
          return;
        } catch {
          /* Permission may be unavailable; the completed PNG is still downloadable. */
        }
      }
      downloadBlob(result.blob, name);
      setMessage(
        `${copy ? 'Clipboard unavailable. PNG downloaded' : 'PNG exported'} · ${result.width} × ${result.height} px.`,
      );
    } catch (error) {
      setMessage(`PNG export failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    } finally {
      setCapturing(false);
    }
  };
  const node = selected ? registry.get(selected) : undefined;
  const override = selected ? document.overrides[selected] : undefined;
  const added = document.added.find((item) => item.id === selected);
  const updateRects = useCallback(() => {
    setRects({
      frame: surface.current?.getBoundingClientRect(),
      selected: selected ? registry.get(selected)?.element.getBoundingClientRect() : undefined,
      hovered: hovered ? registry.get(hovered)?.element.getBoundingClientRect() : undefined,
    });
  }, [selected, hovered, registry]);
  useLayoutEffect(() => {
    if (!enabled) return;
    updateRects();
    const observer = new ResizeObserver(updateRects);
    const transforms = new MutationObserver(updateRects);
    const observed = new Set<Element>();
    if (surface.current) observed.add(surface.current);
    // Zoom changes a viewport's footprint before its transformed descendants resize.
    // Observe the containing layout as well so selection follows fit and panel changes.
    for (const item of registry.values()) {
      let element: HTMLElement | null = item.element;
      while (element && surface.current?.contains(element)) {
        observed.add(element);
        element = element.parentElement;
      }
    }
    for (const element of observed) {
      observer.observe(element);
      transforms.observe(element, { attributes: true, attributeFilter: ['style', 'class'] });
    }
    window.addEventListener('resize', updateRects);
    window.addEventListener('scroll', updateRects, true);
    return () => {
      observer.disconnect();
      transforms.disconnect();
      window.removeEventListener('resize', updateRects);
      window.removeEventListener('scroll', updateRects, true);
    };
  }, [updateRects, document, enabled]);
  const resetProperty = (key: string) => {
    if (!selected) return;
    change((doc) => {
      const item = { ...doc.overrides[selected], style: { ...doc.overrides[selected]?.style } };
      delete (item.style as Record<string, unknown>)[key];
      return { ...doc, overrides: { ...doc.overrides, [selected]: item } };
    });
  };
  const setStyle = (key: string, value: string) => {
    if (!selected) return;
    if (!value.trim()) {
      resetProperty(key);
      return;
    }
    const next = numeric(value);
    if (!validStyleValue(key, next)) {
      setMessage(`Unsupported value for ${label(key)}.`);
      return;
    }
    patch(selected, { style: { [key]: next } });
  };
  const resetComponentProperty = (key?: string) => {
    if (!node) return;
    change((doc) => {
      const props = { ...doc.overrides[node.id]?.props };
      const item: ElementOverride = { ...doc.overrides[node.id], props };
      if (key) {
        delete props[key];
        if (key === 'tone') delete props.variant;
      }
      if (!key || Object.keys(props).length === 0) {
        delete item.props;
        if (item.styleTarget !== 'component') delete item.component;
      }
      return { ...doc, overrides: { ...doc.overrides, [node.id]: item } };
    });
  };
  const setComponentProperty = (key: string, value: string | number | boolean) => {
    if (!node || !isEditableComponent(node.component)) return;
    try {
      const props = {
        ...appliedComponentProps(node.component, current.current.overrides[node.id]?.props),
        [key]: value,
      };
      validateComponentProps(node.component, { ...node.componentProps, ...props });
      patch(node.id, { component: node.component, props });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Invalid component property.');
    }
  };
  const undo = () => {
    const previous = current.current;
    const next = history.current.undo();
    current.current = next;
    setDocument(next);
    const sceneChanged =
      JSON.stringify(next.scene) !== JSON.stringify(previous.scene) ||
      next.composition !== previous.composition;
    if (sceneChanged || JSON.stringify(next.globals) !== JSON.stringify(previous.globals))
      restore(next, { resetRuntime: sceneChanged });
  };
  const redo = () => {
    const previous = current.current;
    const next = history.current.redo();
    current.current = next;
    setDocument(next);
    const sceneChanged =
      JSON.stringify(next.scene) !== JSON.stringify(previous.scene) ||
      next.composition !== previous.composition;
    if (sceneChanged || JSON.stringify(next.globals) !== JSON.stringify(previous.globals))
      restore(next, { resetRuntime: sceneChanged });
  };
  const reorder = (id: string, targetId: string, after = false) => {
    const source = registry.get(id),
      target = registry.get(targetId);
    if (!source || !target || source.parentId !== target.parentId || id === targetId) return;
    const siblings = [...registry.values()]
      .filter((item) => item.parentId === source.parentId)
      .sort(
        (a, b) =>
          Number(
            current.current.overrides[a.id]?.style?.order ?? getComputedStyle(a.element).order ?? 0,
          ) -
          Number(
            current.current.overrides[b.id]?.style?.order ?? getComputedStyle(b.element).order ?? 0,
          ),
      );
    const ordered = siblings.filter((item) => item.id !== id);
    ordered.splice(ordered.findIndex((item) => item.id === targetId) + (after ? 1 : 0), 0, source);
    change((doc) => {
      const overrides = { ...doc.overrides };
      ordered.forEach((item, index) => {
        overrides[item.id] = {
          ...overrides[item.id],
          style: { ...overrides[item.id]?.style, order: index },
        };
      });
      const parent = source.parentId ? registry.get(source.parentId) : undefined;
      if (parent && !['flex', 'grid'].includes(getComputedStyle(parent.element).display))
        overrides[parent.id] = {
          ...overrides[parent.id],
          style: { ...overrides[parent.id]?.style, display: 'flex', flexDirection: 'column' },
        };
      return { ...doc, overrides };
    });
  };
  const nudge = (key: string, amount: number) => {
    if (!node || !selected) return;
    const parent = node.parentId ? registry.get(node.parentId) : undefined;
    const free = parent?.layout === 'free';
    const property =
      key === 'ArrowLeft' || key === 'ArrowRight'
        ? free
          ? 'left'
          : 'marginLeft'
        : free
          ? 'top'
          : 'marginTop';
    const computed = parseFloat(getComputedStyle(node.element)[property]) || 0;
    const sign = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
    patch(selected, {
      style: { ...(free ? { position: 'absolute' } : {}), [property]: computed + sign * amount },
    });
  };
  const handleKeys = (event: React.KeyboardEvent) => {
    if (
      !enabled ||
      event.defaultPrevented ||
      activeGesture.current ||
      (event.target instanceof HTMLElement &&
        event.target.closest('input,textarea,select,[contenteditable]'))
    )
      return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (
      event.key.startsWith('Arrow') &&
      selected &&
      event.target instanceof HTMLElement &&
      event.target.closest('.studio-canvas,[role="tree"]')
    ) {
      event.preventDefault();
      nudge(event.key, event.shiftKey ? 8 : 1);
    } else if (event.key === 'Escape') select(null);
    else if (
      (event.key === 'Delete' || event.key === 'Backspace') &&
      selected &&
      event.target instanceof HTMLElement &&
      event.target.closest('.studio-canvas,[role="tree"]')
    ) {
      event.preventDefault();
      patch(selected, { hidden: true });
    }
  };
  const gesture = (event: PointerEvent, handle: string) => {
    if (!enabled || !node || !selected || event.button !== 0 || activeGesture.current) return;
    event.preventDefault();
    event.stopPropagation();
    const pointerId = event.pointerId;
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    const element = node.element,
      start = { x: event.clientX, y: event.clientY },
      bounds = element.getBoundingClientRect();
    const scale = element.offsetWidth ? bounds.width / element.offsetWidth : 1;
    const original = {
      width: element.offsetWidth || bounds.width,
      height: element.offsetHeight || bounds.height,
    };
    const computed = getComputedStyle(element);
    const left = parseFloat(computed.marginLeft) || 0;
    const top = parseFloat(computed.marginTop) || 0;
    const siblings = [...registry.values()]
      .filter((item) => item.parentId === node.parentId && item.id !== selected)
      .map((item) => item.element.getBoundingClientRect());
    const frame = surface.current?.getBoundingClientRect();
    history.current.begin();
    setGesturing(true);
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const snap = (value: number) => (e.altKey ? Math.round(value) : Math.round(value / 8) * 8);
      const delta = { x: e.clientX - start.x, y: e.clientY - start.y };
      if (handle === 'move') {
        const parent = node.parentId ? registry.get(node.parentId) : undefined;
        const free = parent?.layout === 'free';
        patch(selected, {
          style: free
            ? {
                position: 'absolute',
                left: snap((parseFloat(computed.left) || 0) + delta.x / scale),
                top: snap((parseFloat(computed.top) || 0) + delta.y / scale),
              }
            : {
                marginLeft: snap(left + delta.x / scale),
                marginTop: snap(top + delta.y / scale),
              },
        });
        return;
      }
      const size = resizeBox(original, delta, scale, handle, !e.altKey);
      const result = { ...size };
      const lines: { x?: number; y?: number } = {};
      if (!e.altKey && handle.includes('e')) {
        const snap = snapValue(
          bounds.left + result.width * scale,
          siblings.flatMap((rect) => [rect.left, rect.right, rect.left + rect.width / 2]),
          8 * scale,
          6,
        );
        if (snap.guide !== undefined) {
          result.width = Math.max(8, (snap.value - bounds.left) / scale);
          lines.x = snap.guide - (frame?.left ?? 0);
        }
      }
      if (!e.altKey && handle.includes('s')) {
        const snap = snapValue(
          bounds.top + result.height * scale,
          siblings.flatMap((rect) => [rect.top, rect.bottom, rect.top + rect.height / 2]),
          8 * scale,
          6,
        );
        if (snap.guide !== undefined) {
          result.height = Math.max(8, (snap.value - bounds.top) / scale);
          lines.y = snap.guide - (frame?.top ?? 0);
        }
      }
      const parent = node.parentId ? registry.get(node.parentId) : undefined;
      const free = parent?.layout === 'free';
      const anchor: CSSProperties = {};
      if (handle.includes('w')) {
        if (free) {
          anchor.position = 'absolute';
          anchor.left = (parseFloat(computed.left) || 0) + original.width - result.width;
        } else anchor.marginLeft = left + original.width - result.width;
      }
      if (handle.includes('n')) {
        if (free) {
          anchor.position = 'absolute';
          anchor.top = (parseFloat(computed.top) || 0) + original.height - result.height;
        } else anchor.marginTop = top + original.height - result.height;
      }
      patch(selected, { style: { ...result, ...anchor, flexShrink: 0 } });
      setGuides(lines);
    };
    const finish = (cancelled: boolean) => {
      if (!activeGesture.current) return;
      activeGesture.current = null;
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', end);
      target.removeEventListener('pointercancel', cancel);
      target.removeEventListener('lostpointercapture', cancel);
      window.removeEventListener('keydown', escape, true);
      const next = cancelled ? history.current.cancel() : history.current.commit();
      current.current = next;
      setDocument({ ...next });
      setGuides({});
      setGesturing(false);
      if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
    };
    const end = (e: globalThis.PointerEvent) => {
      if (e.pointerId === pointerId) finish(false);
    };
    const cancel = (e: globalThis.PointerEvent) => {
      if (e.pointerId === pointerId) finish(true);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      finish(true);
    };
    activeGesture.current = () => finish(true);
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', cancel);
    target.addEventListener('lostpointercapture', cancel);
    window.addEventListener('keydown', escape, true);
  };
  const boxStyle = (rect?: DOMRect): CSSProperties => {
    const frame = rects.frame;
    if (!rect || !frame) return { display: 'none' };
    const sx = frame.width / (surface.current?.offsetWidth || frame.width) || 1,
      sy = frame.height / (surface.current?.offsetHeight || frame.height) || 1;
    return {
      left: (rect.left - frame.left) / sx + (surface.current?.scrollLeft || 0),
      top: (rect.top - frame.top) / sy + (surface.current?.scrollTop || 0),
      width: rect.width / sx,
      height: rect.height / sy,
    };
  };
  const bridgeState = useRef({ enabled, selected, storyId, registry, document: activeDocument });
  bridgeState.current = { enabled, selected, storyId, registry, document: activeDocument };
  const bridgeActions = useRef({ setEnabled, undo, redo });
  bridgeActions.current = { setEnabled, undo, redo };
  useEffect(() => {
    if (!window.location.pathname.endsWith('iframe.html')) return;
    let clean: (() => void) | undefined,
      disposed = false;
    void import('../addons/preview')
      .then(({ connectInspector }) => {
        if (disposed) return;
        const receive = (action: InspectorAction) => {
          if (!action || typeof action !== 'object') return;
          if (action.type === 'edit' && typeof action.enabled === 'boolean')
            bridgeActions.current.setEnabled(action.enabled);
          else if (action.type === 'select' && bridgeState.current.registry.has(action.id)) {
            select(action.id);
            bridgeActions.current.setEnabled(true);
          } else if (action.type === 'undo' && modeRef.current === 'lab')
            bridgeActions.current.undo();
          else if (action.type === 'redo' && modeRef.current === 'lab')
            bridgeActions.current.redo();
        };
        clean = connectInspector(receive, () => {
          const state = bridgeState.current;
          return {
            enabled: state.enabled,
            selected: state.selected,
            storyId: state.storyId,
            changes: Object.keys(state.document.overrides).length,
            layers: [...state.registry.values()].map(
              ({ element: _element, ...metadata }) => metadata,
            ),
          };
        });
      })
      .catch(() => {
        /* The standalone studio has no Storybook channel. */
      });
    return () => {
      disposed = true;
      clean?.();
    };
  }, []);
  const layers: RegisteredElement[] = [];
  const visit = (parentId?: string) => {
    [...registry.values()]
      .filter(
        (item) =>
          item.parentId === parentId ||
          (parentId === undefined && item.parentId && !registry.has(item.parentId)),
      )
      .sort(
        (a, b) =>
          Number(document.overrides[a.id]?.style?.order ?? 0) -
          Number(document.overrides[b.id]?.style?.order ?? 0),
      )
      .forEach((item) => {
        if (layers.some((layer) => layer.id === item.id)) return;
        layers.push(item);
        visit(item.id);
      });
  };
  visit();
  const context = useMemo(
    () => ({
      document: activeDocument,
      enabled,
      selected,
      registry,
      register,
      select,
      change,
      patch,
    }),
    [activeDocument, enabled, selected, registry, register, change, patch],
  );
  const crumbs: RegisteredElement[] = [];
  let ancestor = node;
  const visited = new Set<string>();
  while (ancestor && !visited.has(ancestor.id)) {
    visited.add(ancestor.id);
    crumbs.unshift(ancestor);
    ancestor = ancestor.parentId ? registry.get(ancestor.parentId) : undefined;
  }
  const add = (component: AddedElement['component']) => {
    if (!selected || !node?.container) return;
    const id = `${selected}.added-${crypto.randomUUID().slice(0, 8)}`;
    change((doc) => ({
      ...doc,
      added: [
        ...doc.added,
        {
          id,
          parentId: selected,
          component,
          text:
            component === 'Button'
              ? 'New button'
              : component === 'Card'
                ? 'New card'
                : component === 'Badge'
                  ? 'New badge'
                  : 'Your text',
        },
      ],
    }));
    select(id);
  };
  const importDocument = (text: string) => {
    try {
      const next = parseDocument(text);
      if (!canRestoreDocument(next, storyId))
        throw new Error(`This experiment belongs to “${next.storyId}”. Open that story first.`);
      for (const [id, item] of Object.entries(next.overrides)) {
        const instance = registry.get(id);
        if (!instance || !item.component) continue;
        if (item.component !== instance.component)
          throw new Error(`Component descriptor does not match layer “${id}”.`);
        validateComponentProps(item.component, { ...instance.componentProps, ...item.props });
      }
      onWorkspaceChange?.('lab');
      apply(next);
      if (next.baseline === BASELINE) setHasDraft(true);
      setShowImport(false);
    } catch (error) {
      setMessage(
        `Import failed: ${error instanceof Error ? error.message : 'invalid document'}. Correct the file and try again; your draft is unchanged.`,
      );
    }
  };
  const retrySavedDraft = async () => {
    const revision = ++draftLoadRevision.current;
    setRetryingDraft(true);
    try {
      const saved = await loadDraft(storyId);
      if (revision !== draftLoadRevision.current) return;
      if (saved && !canRestoreDocument(saved, storyId))
        throw new Error('This saved draft belongs to an unavailable composition.');
      protectedDraft.current = false;
      setDraftRecovery('');
      autosaveSuppressed.current = false;
      if (saved) apply(saved, modeRef.current === 'lab');
      setStatus(saved ? 'Saved draft restored' : 'No saved draft found');
    } catch (error) {
      setDraftRecovery(error instanceof Error ? error.message : 'Storage unavailable.');
    } finally {
      setRetryingDraft(false);
    }
  };
  const tokens = Object.fromEntries(
    Object.entries(activeDocument.tokens).map(([key, value]) => [
      `--exo-${key.replace(/^--exo-/, '')}`,
      value,
    ]),
  ) as CSSProperties;
  const dirty = savedJSON !== JSON.stringify(document);
  const feedback = message && (
    <div
      className={`studio-notice ${showImport ? 'studio-import-feedback' : 'studio-feedback'}`}
      role="status"
      aria-label="Studio status"
    >
      {message}
      <button type="button" aria-label="Dismiss notification" onClick={() => setMessage('')}>
        ×
      </button>
    </div>
  );
  const experimentControls = (
    <div className="studio-experiments">
      <div className="studio-panel-heading">EXPERIMENTS</div>
      <label>
        Name
        <input
          aria-label="Experiment name"
          value={document.name}
          maxLength={100}
          onChange={(e) => change((doc) => ({ ...doc, name: e.target.value }))}
        />
      </label>
      <button
        type="button"
        className="studio-primary"
        disabled={!ready}
        onClick={async () => {
          try {
            const all = await saveExperiment(exportDocument());
            setExperiments(all);
            setSavedJSON(JSON.stringify(document));
            setMessage('Named experiment saved on this device.');
          } catch (error) {
            setMessage(
              `Save failed: ${error instanceof Error ? error.message : 'storage unavailable'}`,
            );
          }
        }}
      >
        Save experiment
      </button>
      <button
        type="button"
        disabled={!ready}
        onClick={async () => {
          try {
            const next = portableDocument(snapshot(current.current), []);
            const all = await saveTarget(next);
            const saved = all.at(-1)!;
            setTargets(all);
            setTargetId(saved.id);
            setMessage(
              `Target saved on this device: “${saved.document.name}” (proposed). View it in Targets; Current keeps its released design.`,
            );
          } catch (error) {
            setMessage(
              `Target save failed: ${error instanceof Error ? error.message : 'storage unavailable'}`,
            );
          }
        }}
      >
        Save as Target
      </button>
      <button
        type="button"
        onClick={() => {
          try {
            const next = {
              ...exportDocument(),
              name: uniqueDocumentName(`${document.name.slice(0, 95)} copy`, [
                document.name,
                ...experiments.map((item) => item.name),
                ...targets.map((item) => item.document.name),
              ]),
              ...(document.target ? { target: { status: 'proposed' as const } } : {}),
            };
            apply(next);
            setSavedJSON('');
            setMessage('Draft duplicated. Give this copy a name and save it when ready.');
          } catch (error) {
            setMessage(
              `Duplicate failed: ${error instanceof Error ? error.message : 'invalid document'}`,
            );
          }
        }}
      >
        Duplicate draft
      </button>
      <button
        type="button"
        onClick={async () => {
          autosaveSuppressed.current = true;
          draftLoadRevision.current++;
          try {
            await discardDraft(storyId);
            protectedDraft.current = false;
            setDraftRecovery('');
            const next = createDocument(storyId, globals);
            history.current = new History(next);
            current.current = next;
            setDocument(next);
            setHasDraft(false);
            setSavedJSON('');
            select(null);
            onWorkspaceChange?.('current');
            setMessage('');
          } catch {
            setMessage('Draft could not be discarded: storage unavailable.');
          }
        }}
      >
        Discard draft
      </button>
      <select
        aria-label="Open saved experiment"
        defaultValue=""
        onChange={(e) => {
          const item = experiments.find((item) => item.id === e.target.value);
          if (item) {
            apply(item.document);
            setSavedJSON(JSON.stringify(item.document));
          }
          e.target.value = '';
        }}
      >
        <option value="" disabled>
          Open a saved experiment…
        </option>
        {experiments
          .filter((item) => canRestoreDocument(item.document, storyId))
          .map((item) => (
            <option value={item.id} key={item.id}>
              {item.name}
            </option>
          ))}
      </select>
    </div>
  );
  return (
    <DesignContext.Provider value={context}>
      <div
        className={`studio-editor ${enabled ? 'is-editing' : 'is-preview'}${panels.layers ? ' has-layers' : ''}${panels.inspector ? ' has-inspector' : ''}`}
        onKeyDown={handleKeys}
        tabIndex={-1}
        data-testid="studio-editor"
        data-workspace={mode}
      >
        <header className="studio-editor-toolbar" role="group" aria-label="Authoring toolbar">
          {toolbarBrand}
          {workspace !== undefined && (
            <div className="studio-workspaces" role="group" aria-label="Design workspace">
              {(['current', 'lab', 'targets'] as const).map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={mode === value}
                  onClick={() => onWorkspaceChange?.(value)}
                >
                  {value === 'current' ? 'Current' : value === 'lab' ? 'Lab' : 'Targets'}
                </button>
              ))}
            </div>
          )}
          {mode === 'targets' ? (
            <div className="studio-targets" role="group" aria-label="Saved targets">
              <select
                aria-label="Open saved target"
                value={targetId}
                onChange={(event) => {
                  const next = targets.find((item) => item.id === event.target.value);
                  if (!next) return;
                  if (next.document.baseline !== BASELINE) {
                    setPendingLegacy(next.document);
                    return;
                  }
                  setPendingLegacy(null);
                  setTargetId(next.id);
                  restore(next.document);
                }}
              >
                <option value="">Choose a saved target…</option>
                {targets
                  .filter((item) => canRestoreDocument(item.document, storyId))
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.document.name} · {item.document.scene?.surface ?? item.document.storyId}
                    </option>
                  ))}
              </select>
              <label>
                Status
                <select
                  aria-label="Target status"
                  disabled={!targetDocument}
                  value={targetDocument?.target?.status ?? 'proposed'}
                  onChange={async (event) => {
                    const status = event.target.value;
                    if (status !== 'proposed' && status !== 'approved') return;
                    try {
                      setTargets(await setTargetStatus(targetId, status));
                      setMessage(`Target marked ${status}.`);
                    } catch (error) {
                      setMessage(
                        `Target status was not saved: ${error instanceof Error ? error.message : 'storage unavailable'}`,
                      );
                    }
                  }}
                >
                  <option value="proposed">Proposed</option>
                  <option value="approved">Approved</option>
                </select>
              </label>
              <button
                type="button"
                disabled={!targetDocument}
                onClick={() => {
                  if (!targetDocument) return;
                  apply({ ...structuredClone(targetDocument), target: { status: 'proposed' } });
                  onWorkspaceChange?.('lab');
                  setEnabled(true);
                }}
              >
                Open target in Lab
              </button>
              <button
                type="button"
                disabled={!targetDocument}
                onClick={async () => {
                  try {
                    setTargets(await deleteTarget(targetId));
                    setTargetId('');
                    setMessage('Target removed. Its Lab draft and Current remain available.');
                  } catch {
                    setMessage('Target could not be removed: storage unavailable.');
                  }
                }}
              >
                Delete target
              </button>
            </div>
          ) : (
            toolbarNavigation
          )}
          <div className="studio-toolbar-spacer" />
          {mode === 'lab' && (
            <span
              className="studio-draft-status"
              title="Local draft status"
              data-error={/not saved|unavailable|paused/.test(status)}
            >
              {dirty ? status : 'Named experiment saved'}
            </span>
          )}
          {mode === 'lab' && ready && !pendingLegacy && !panels.layers && (
            <ToolbarPopover label="Experiment options" caption="Experiment">
              <div className="studio-experiment-menu">{experimentControls}</div>
            </ToolbarPopover>
          )}
          {(toolbarView || enabled) && (
            <ToolbarPopover label="View settings" caption="View">
              {enabled && (
                <div className="studio-panel-options" role="group" aria-label="Editor panels">
                  <label>
                    <input
                      type="checkbox"
                      checked={panels.layers}
                      onChange={(event) => panels.toggle('layers', event.target.checked)}
                    />
                    Layers panel
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={panels.inspector}
                      onChange={(event) => panels.toggle('inspector', event.target.checked)}
                    />
                    Inspector panel
                  </label>
                </div>
              )}
              {mode === 'targets' && toolbarNavigation}
              <fieldset
                className="studio-view-fields"
                aria-label="Workspace appearance"
                disabled={mode === 'lab' && !ready}
              >
                {toolbarView}
              </fieldset>
            </ToolbarPopover>
          )}
          <ToolbarPopover label="Export options" caption="Export" closeOnAction>
            <div className="studio-export-actions">
              <button
                type="button"
                onClick={() => {
                  try {
                    const url = new URL(window.location.href);
                    url.hash = encodeShare(exportDocument());
                    historyReplace(url);
                    if (navigator.clipboard?.writeText) {
                      navigator.clipboard
                        .writeText(url.href)
                        .then(() => setMessage('Share link copied.'))
                        .catch(() => setMessage(`Share link: ${url.href}`));
                    } else setMessage(`Share link: ${url.href}`);
                  } catch (error) {
                    setMessage(String(error));
                  }
                }}
              >
                Share
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    download(
                      `${activeDocument.name.replace(/[^a-z0-9-]/gi, '-')}.json`,
                      JSON.stringify(exportDocument(), null, 2),
                      'application/json',
                    );
                  } catch (error) {
                    setMessage(
                      `JSON export failed: ${error instanceof Error ? error.message : 'unknown error'}`,
                    );
                  }
                }}
              >
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    download(
                      `${activeDocument.name.replace(/[^a-z0-9-]/gi, '-')}.tsx`,
                      tsxSuggestions(exportDocument()),
                      'text/typescript',
                    );
                    setMessage(
                      'TSX exported. Place it in src/targets/ to replay the shared composition with this configuration.',
                    );
                  } catch (error) {
                    setMessage(String(error));
                  }
                }}
              >
                Export TSX
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    download(
                      `${activeDocument.name.replace(/[^a-z0-9-]/gi, '-')}-handoff.md`,
                      nativeHandoff(exportDocument()),
                      'text/markdown',
                    );
                  } catch (error) {
                    setMessage(
                      `Handoff export failed: ${error instanceof Error ? error.message : 'invalid document'}`,
                    );
                  }
                }}
              >
                Native handoff
              </button>
              <button type="button" disabled={capturing} onClick={() => void exportPNG()}>
                Export PNG
              </button>
              {mode === 'lab' && (
                <button
                  type="button"
                  disabled={capturing || !selected}
                  onClick={() => void exportPNG(true)}
                >
                  Component PNG
                </button>
              )}
              <button
                type="button"
                disabled={capturing}
                onClick={() => void exportPNG(false, true)}
              >
                Copy PNG
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessage('');
                  setShowImport(true);
                }}
              >
                Import
              </button>
            </div>
          </ToolbarPopover>
          {mode === 'lab' && (
            <div className="studio-history" role="group" aria-label="Design history">
              <button
                type="button"
                onClick={undo}
                disabled={!history.current.canUndo}
                title="Undo (⌘/Ctrl Z)"
              >
                ↶ Undo
              </button>
              <button type="button" onClick={redo} disabled={!history.current.canRedo}>
                ↷ Redo
              </button>
            </div>
          )}
          {mode === 'lab' && (
            <div className="studio-mode">
              <button type="button" aria-pressed={!enabled} onClick={() => setEnabled(false)}>
                Preview
              </button>
              <button type="button" aria-pressed={enabled} onClick={() => setEnabled(true)}>
                Edit design
              </button>
            </div>
          )}
          {mode === 'current' && (
            <div className="studio-current-actions">
              <button type="button" className="studio-primary" onClick={() => setEnabled(true)}>
                {hasDraft ? 'Reopen Lab draft' : 'Open in Lab'}
              </button>
              {hasDraft && (
                <button
                  type="button"
                  onClick={() => {
                    change(() =>
                      portableDocument(
                        createDocument(storyId, globals),
                        registry.values(),
                        sceneRef.current,
                        compositionRef.current,
                      ),
                    );
                    setSavedJSON('');
                    setEnabled(true);
                  }}
                >
                  New from Current
                </button>
              )}
            </div>
          )}
        </header>
        {mode === 'lab' && draftRecovery && (
          <div
            className="studio-notice studio-recovery"
            role="status"
            aria-label="Saved draft recovery"
          >
            <span>
              Saved draft unavailable. Autosave is paused and the original is preserved.{' '}
              {draftRecovery}
            </span>
            <button type="button" disabled={retryingDraft} onClick={() => void retrySavedDraft()}>
              Retry saved draft
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const original = await readDraft(storyId);
                  if (original === undefined) throw new Error('No saved draft was found.');
                  download(
                    'saved-draft-recovery.json',
                    typeof original === 'string' ? original : JSON.stringify(original, null, 2),
                    'application/json',
                  );
                } catch (error) {
                  setMessage(
                    `Saved draft could not be downloaded: ${error instanceof Error ? error.message : 'storage unavailable'}`,
                  );
                }
              }}
            >
              Download saved draft
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const next = exportDocument();
                  await saveDraft(next, storyId);
                  draftLoadRevision.current++;
                  protectedDraft.current = false;
                  autosaveSuppressed.current = false;
                  setDraftRecovery('');
                  setHasDraft(true);
                  setStatus('Draft autosaved');
                } catch (error) {
                  setMessage(
                    `Saved draft was kept: ${error instanceof Error ? error.message : 'storage unavailable'}`,
                  );
                }
              }}
            >
              Replace saved draft
            </button>
          </div>
        )}
        {mode !== 'current' && pendingLegacy && (
          <div
            className="studio-notice studio-migration"
            role="status"
            aria-label="Baseline migration"
          >
            <span>“{pendingLegacy.name}” uses an older version. Update it to open it in Lab.</span>
            <button
              type="button"
              onClick={() => {
                const next = migrateDocument(pendingLegacy);
                setPendingLegacy(null);
                onWorkspaceChange?.('lab');
                apply(next);
                setHasDraft(true);
                setEnabled(true);
              }}
            >
              Update &amp; open
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingLegacy(null);
                if (mode === 'lab') onWorkspaceChange?.('current');
              }}
            >
              Cancel
            </button>
          </div>
        )}
        {!showImport && feedback}
        {showImport && (
          <div
            className="studio-import-backdrop"
            onClick={(event) => {
              if (event.target === event.currentTarget) closeImport();
            }}
          >
            <div
              className="studio-import"
              ref={importPanel}
              role="dialog"
              aria-modal="true"
              aria-label="Import design"
              onKeyDown={(event) => {
                event.stopPropagation();
                if (event.key === 'Escape') {
                  event.preventDefault();
                  event.stopPropagation();
                  closeImport();
                }
                if (event.key !== 'Tab') return;
                const controls = Array.from(
                  event.currentTarget.querySelectorAll<HTMLElement>(
                    'button:not(:disabled), input:not(:disabled), textarea',
                  ),
                );
                const first = controls[0],
                  last = controls.at(-1);
                if (event.shiftKey && event.target === first) {
                  event.preventDefault();
                  last?.focus();
                } else if (!event.shiftKey && event.target === last) {
                  event.preventDefault();
                  first?.focus();
                }
              }}
            >
              {feedback}
              <label>
                Paste an experiment JSON
                <textarea
                  aria-label="Experiment JSON"
                  value={importText}
                  onChange={(e) => {
                    setImportText(e.target.value);
                    setMessage('');
                  }}
                />
              </label>
              <input
                type="file"
                aria-label="Upload JSON file"
                accept=".json,application/json"
                ref={upload}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 500_000) {
                    setMessage('File is too large (500 KB limit).');
                    return;
                  }
                  try {
                    importDocument(await file.text());
                  } catch (error) {
                    setMessage(
                      `File could not be read: ${error instanceof Error ? error.message : 'unknown error'}`,
                    );
                  }
                }}
              />
              <button type="button" onClick={() => importDocument(importText)}>
                Apply import
              </button>
              <button type="button" onClick={closeImport}>
                Cancel
              </button>
            </div>
          </div>
        )}
        <div className="studio-editor-body">
          {panels.layers && (
            <aside className="studio-layer-panel" aria-label="Layers">
              <div className="studio-panel-heading">
                Layers
                <div>
                  <span>{registry.size}</span>
                  <button
                    type="button"
                    className="studio-panel-collapse"
                    aria-label="Collapse layers"
                    title="Collapse layers"
                    onClick={() => collapsePanel('layers')}
                  >
                    ‹
                  </button>
                </div>
              </div>
              <div role="tree" aria-label="Editable layers">
                {layers.map((item) => {
                  let depth = 0,
                    p = item.parentId;
                  const seen = new Set<string>();
                  while (p && !seen.has(p)) {
                    seen.add(p);
                    depth++;
                    p = registry.get(p)?.parentId;
                  }
                  return (
                    <button
                      type="button"
                      role="treeitem"
                      aria-selected={selected === item.id}
                      key={item.id}
                      className="studio-layer"
                      style={{ paddingLeft: 12 + depth * 12 }}
                      draggable
                      onDragStart={(e) => {
                        dragLayer.current = item.id;
                        e.dataTransfer.setData('text/plain', item.id);
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const id = dragLayer.current ?? e.dataTransfer.getData('text/plain');
                        if (canMoveAdded(current.current, id, item.id, registry.values()))
                          change((doc) => moveAdded(doc, id, item.id, registry.values()));
                        else if (registry.get(id)?.parentId === item.parentId) reorder(id, item.id);
                        else if (id !== item.id)
                          setMessage(
                            'This move is unsupported. Move added layers into a compatible container; native layers can only be reordered among siblings.',
                          );
                        dragLayer.current = null;
                      }}
                      onClick={() => {
                        select(item.id);
                        item.element.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
                      }}
                    >
                      <span aria-hidden="true">{item.container ? '▣' : '◇'}</span>
                      <span>{item.name}</span>
                      {document.overrides[item.id]?.hidden && <span title="Hidden">◌</span>}
                    </button>
                  );
                })}
              </div>
              {experimentControls}
            </aside>
          )}
          <div
            className="studio-canvas"
            ref={surface}
            tabIndex={enabled ? 0 : -1}
            style={tokens}
            onPointerDownCapture={(event) => {
              if (!enabled || (event.target as HTMLElement).closest('.studio-selection-box'))
                return;
              const target = (event.target as HTMLElement).closest<HTMLElement>(
                '[data-editable-id]',
              );
              if (target) {
                event.preventDefault();
                event.stopPropagation();
                select(target.dataset.editableId ?? null);
                surface.current?.focus({ preventScroll: true });
              }
            }}
            onKeyDownCapture={(event) => {
              if (
                !enabled ||
                event.key === 'Tab' ||
                event.target === event.currentTarget ||
                (event.target as HTMLElement).closest(
                  '.studio-selection-box,[data-capture-exclude]',
                )
              )
                return;
              handleKeys(event);
              event.preventDefault();
              event.stopPropagation();
            }}
            onBeforeInputCapture={(event) => {
              if (enabled) event.preventDefault();
            }}
            onPasteCapture={(event) => {
              if (enabled) {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
            onClickCapture={(event) => {
              if (enabled && !(event.target as HTMLElement).closest('.studio-selection-box')) {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
            onPointerMove={(event) => {
              if (!enabled) return;
              setHovered(
                (event.target as HTMLElement).closest<HTMLElement>('[data-editable-id]')?.dataset
                  .editableId ?? null,
              );
            }}
            onPointerLeave={() => setHovered(null)}
          >
            {children}
            {enabled && hovered !== selected && (
              <div className="studio-hover-box" style={boxStyle(rects.hovered)} />
            )}
            {enabled && node && !override?.hidden && (
              <div className="studio-selection-box" style={boxStyle(rects.selected)}>
                <button
                  className="studio-selection-label"
                  type="button"
                  onPointerDown={(event) => gesture(event, 'move')}
                  title="Drag to adjust layout spacing"
                >
                  {node.name}{' '}
                  <span>
                    {Math.round(node.element.offsetWidth)} × {Math.round(node.element.offsetHeight)}
                  </span>
                </button>
                {['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((handle) => (
                  <button
                    type="button"
                    key={handle}
                    className={`studio-resize studio-resize-${handle}`}
                    aria-label={`Resize ${handle}`}
                    onPointerDown={(event) => gesture(event, handle)}
                  />
                ))}
              </div>
            )}
            {enabled && guides.x !== undefined && (
              <div className="studio-guide studio-guide-x" style={{ left: guides.x }} />
            )}
            {enabled && guides.y !== undefined && (
              <div className="studio-guide studio-guide-y" style={{ top: guides.y }} />
            )}
          </div>
          {panels.inspector && (
            <aside className="studio-property-panel" aria-label="Design inspector">
              <div className="studio-panel-heading">
                Inspector
                <button
                  type="button"
                  className="studio-panel-collapse"
                  aria-label="Collapse inspector"
                  title="Collapse inspector"
                  onClick={() => collapsePanel('inspector')}
                >
                  ›
                </button>
              </div>
              {node ? (
                <>
                  <h3>{node.name}</h3>
                  <p className="studio-measurements">
                    {node.element.offsetWidth} × {node.element.offsetHeight} px ·{' '}
                    {node.layout ?? 'flow'} layout
                  </p>
                  <details className="studio-source-details">
                    <summary>Source &amp; hierarchy</summary>
                    <nav className="studio-breadcrumbs" aria-label="Selection hierarchy">
                      {crumbs.map((item) => (
                        <button key={item.id} type="button" onClick={() => select(item.id)}>
                          {item.name}
                        </button>
                      ))}
                    </nav>
                    <code className="studio-source">
                      {node.source ?? 'Source mapping unavailable'}
                    </code>
                    <code className="studio-stable-id">{node.id}</code>
                  </details>
                  <div className="studio-element-actions">
                    <button
                      type="button"
                      onClick={() => patch(node.id, { hidden: !override?.hidden })}
                    >
                      {override?.hidden ? 'Show layer' : 'Hide layer'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        change((doc) => {
                          const next = { ...doc.overrides };
                          delete next[node.id];
                          return { ...doc, overrides: next };
                        })
                      }
                    >
                      Reset layer
                    </button>
                  </div>
                  {hasComponentStyleTarget(node.component) && (
                    <label className="studio-text-editor">
                      Style target
                      <select
                        aria-label="Style target"
                        value={defaultStyleTarget(override)}
                        onChange={(event) =>
                          patch(node.id, {
                            component: node.component as ElementOverride['component'],
                            styleTarget: event.target.value as 'frame' | 'component',
                          })
                        }
                      >
                        <option value="component">Actual {node.component} control</option>
                        <option value="frame">Layer frame (legacy)</option>
                      </select>
                      <small>Spacing outside the item and layout order stay on its frame.</small>
                    </label>
                  )}
                  {(node.editableText || added) && (
                    <label className="studio-text-editor">
                      Text
                      <textarea
                        aria-label="Layer text"
                        value={
                          override?.text ??
                          added?.text ??
                          node.textContent ??
                          node.element.textContent ??
                          ''
                        }
                        onFocus={() => history.current.begin()}
                        onBlur={() => history.current.commit()}
                        onChange={(e) => patch(node.id, { text: e.target.value })}
                        maxLength={4000}
                      />
                    </label>
                  )}
                  {added && (
                    <div className="studio-element-actions">
                      <select
                        aria-label="Component type"
                        value={added.component}
                        onChange={(e) => {
                          const component = e.target.value as AddedElement['component'];
                          change((doc) => ({
                            ...doc,
                            overrides: {
                              ...doc.overrides,
                              [added.id]: {
                                ...doc.overrides[added.id],
                                component,
                                styleTarget: hasComponentStyleTarget(component)
                                  ? doc.overrides[added.id]?.styleTarget
                                  : 'frame',
                                props: appliedComponentProps(
                                  component,
                                  doc.overrides[added.id]?.props,
                                ),
                              },
                            },
                            added: doc.added.map((item) =>
                              item.id === added.id
                                ? {
                                    ...item,
                                    component,
                                  }
                                : item,
                            ),
                          }));
                        }}
                      >
                        {['Button', 'Text', 'Card', 'Badge'].map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            const copy = duplicateAdded(current.current, added.id);
                            change(() => copy.document);
                            select(copy.id);
                          } catch (error) {
                            setMessage(String(error));
                          }
                        }}
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          change((doc) => {
                            const removed = new Set([added.id]);
                            let count = -1;
                            while (count !== removed.size) {
                              count = removed.size;
                              doc.added.forEach((item) => {
                                if (removed.has(item.parentId)) removed.add(item.id);
                              });
                            }
                            const next = { ...doc.overrides };
                            removed.forEach((id) => delete next[id]);
                            return {
                              ...doc,
                              added: doc.added.filter((item) => !removed.has(item.id)),
                              overrides: next,
                            };
                          });
                          select(added.parentId);
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  {added && (
                    <label className="studio-text-editor">
                      Move to container
                      <select
                        aria-label="Move to container"
                        value=""
                        onChange={(event) =>
                          change((doc) =>
                            moveAdded(doc, added.id, event.target.value, registry.values()),
                          )
                        }
                      >
                        <option value="">Choose a destination…</option>
                        {[...registry.values()]
                          .filter((item) =>
                            canMoveAdded(document, added.id, item.id, registry.values()),
                          )
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                      </select>
                      <small>
                        Added branches keep their stable IDs. Native application layers keep their
                        application-owned parents.
                      </small>
                    </label>
                  )}
                  {node.container && (
                    <div className="studio-add-elements">
                      <span>Add to container</span>
                      {(['Button', 'Text', 'Card', 'Badge'] as const).map((component) => (
                        <button type="button" key={component} onClick={() => add(component)}>
                          + {component}
                        </button>
                      ))}
                    </div>
                  )}
                  {!!node.propDescriptors?.length && (
                    <details className="studio-property-group" open>
                      <summary>Component properties</summary>
                      <p className="studio-panel-hint">
                        {node.component} · Original values remain available through Reset.
                      </p>
                      <div className="studio-fields">
                        {node.propDescriptors.map((descriptor) => {
                          const values = appliedComponentProps(node.component, override?.props);
                          const value = values[descriptor.name];
                          const baseline =
                            node.componentProps?.[descriptor.name] ?? descriptor.defaultValue;
                          const inputLabel = `Component ${descriptor.label}`;
                          return (
                            <label
                              className="studio-property"
                              key={`${node.id}:prop:${descriptor.name}`}
                            >
                              <span>{descriptor.label}</span>
                              <div>
                                {descriptor.kind === 'boolean' ? (
                                  <input
                                    type="checkbox"
                                    aria-label={inputLabel}
                                    checked={Boolean(value ?? baseline)}
                                    onChange={(event) =>
                                      setComponentProperty(descriptor.name, event.target.checked)
                                    }
                                  />
                                ) : descriptor.kind === 'enum' ? (
                                  <select
                                    aria-label={inputLabel}
                                    value={String(value ?? '')}
                                    onChange={(event) =>
                                      event.target.value
                                        ? setComponentProperty(descriptor.name, event.target.value)
                                        : resetComponentProperty(descriptor.name)
                                    }
                                  >
                                    <option value="">Default ({String(baseline ?? 'none')})</option>
                                    {descriptor.options?.map((option) => (
                                      <option key={option}>{option}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <PropertyInput
                                    aria-label={inputLabel}
                                    type={descriptor.kind === 'number' ? 'number' : 'text'}
                                    min={descriptor.min}
                                    max={descriptor.max}
                                    maxLength={200}
                                    value={String(value ?? '')}
                                    placeholder={String(baseline ?? 'Default')}
                                    onFocus={() => history.current.begin()}
                                    onBlur={() => {
                                      history.current.commit();
                                      setDocument({ ...current.current });
                                    }}
                                    onChange={(event) => {
                                      const next = event.target.value;
                                      if (descriptor.kind === 'number' && next === '')
                                        resetComponentProperty(descriptor.name);
                                      else
                                        setComponentProperty(
                                          descriptor.name,
                                          descriptor.kind === 'number' ? Number(next) : next,
                                        );
                                    }}
                                  />
                                )}
                                <button
                                  type="button"
                                  className="studio-reset-property"
                                  aria-label={`Reset component ${descriptor.label}`}
                                  disabled={value === undefined}
                                  onClick={() => resetComponentProperty(descriptor.name)}
                                >
                                  ↺
                                </button>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        className="studio-component-reset"
                        disabled={!override?.props}
                        onClick={() => resetComponentProperty()}
                      >
                        Reset component properties
                      </button>
                    </details>
                  )}
                  <details className="studio-property-group">
                    <summary>Paste CSS declarations</summary>
                    <label className="studio-css-input">
                      Allowed design properties only
                      <textarea
                        aria-label="CSS declarations"
                        value={cssText}
                        onChange={(event) => setCSSText(event.target.value)}
                        placeholder="padding: 16px; gap: 12px; white-space: normal;"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          if (/url\s*\(|javascript|expression|@|[{}<>\\]|\/\*/i.test(cssText))
                            throw new Error('CSS contains an unsupported statement or resource.');
                          const style: Record<string, string | number> = {};
                          for (const declaration of cssText
                            .split(';')
                            .filter((value) => value.trim())) {
                            const separator = declaration.indexOf(':');
                            if (separator < 1)
                              throw new Error('Use CSS property: value declarations.');
                            const key = declaration
                              .slice(0, separator)
                              .trim()
                              .replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());
                            const value = numeric(declaration.slice(separator + 1).trim());
                            if (!validStyleValue(key, value))
                              throw new Error(`Unsupported or unsafe style: ${key}.`);
                            style[key] = value;
                          }
                          if (!Object.keys(style).length)
                            throw new Error('Enter one or more CSS declarations.');
                          patch(node.id, { style });
                          setCSSText('');
                          setMessage('CSS declarations applied as one undoable design edit.');
                        } catch (error) {
                          setMessage(error instanceof Error ? error.message : 'Invalid CSS.');
                        }
                      }}
                    >
                      Apply CSS
                    </button>
                  </details>
                  {Object.entries(groups).map(([title, fields]) => (
                    <details
                      className="studio-property-group"
                      key={title}
                      open={title === 'Size' || title === 'Spacing'}
                    >
                      <summary>{title}</summary>
                      <div className="studio-fields">
                        {fields.map((key) => {
                          const value = (override?.style as Record<string, unknown> | undefined)?.[
                            key
                          ];
                          const surfaceElement =
                            hasComponentStyleTarget(node.component) &&
                            defaultStyleTarget(override) === 'component' &&
                            !isFrameProperty(key)
                              ? (node.element.querySelector<HTMLElement>(
                                  `:scope ${COMPONENT_STYLE_SELECTORS[node.component!]}`,
                                ) ?? node.element)
                              : node.element;
                          const computed = getComputedStyle(surfaceElement).getPropertyValue(
                            key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
                          );
                          return (
                            <label className="studio-property" key={`${node.id}:${key}`}>
                              <span>{label(key)}</span>
                              <div>
                                {choices[key] ? (
                                  <select
                                    aria-label={label(key)}
                                    value={String(value ?? '')}
                                    onChange={(e) => setStyle(key, e.target.value)}
                                  >
                                    <option value="">Default ({computed})</option>
                                    {choices[key].map((choice) => (
                                      <option key={choice}>{choice}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <PropertyInput
                                    aria-label={label(key)}
                                    value={String(value ?? '')}
                                    placeholder={computed || 'auto'}
                                    list={
                                      ['color', 'backgroundColor', 'borderColor'].includes(key)
                                        ? 'studio-token-values'
                                        : undefined
                                    }
                                    onFocus={() => history.current.begin()}
                                    onBlur={() => {
                                      history.current.commit();
                                      setDocument({ ...current.current });
                                    }}
                                    onChange={(e) => setStyle(key, e.target.value)}
                                  />
                                )}
                                <button
                                  type="button"
                                  className="studio-reset-property"
                                  aria-label={`Reset ${label(key)}`}
                                  disabled={value === undefined}
                                  onClick={() => resetProperty(key)}
                                >
                                  ↺
                                </button>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </details>
                  ))}
                </>
              ) : (
                <div className="studio-empty-selection">
                  <span>↖</span>
                  <h3>Select an element</h3>
                  <p>Click the canvas or choose a layer to edit its design.</p>
                  <p>
                    Arrow keys nudge 1 px. Shift nudges 8 px. Hold Alt to resize without snapping.
                  </p>
                </div>
              )}
              <details className="studio-property-group">
                <summary>Theme tokens</summary>
                <div className="studio-fields">
                  {TOKEN_NAMES.map((token) => (
                    <label className="studio-property" key={token}>
                      <span>{token}</span>
                      <div>
                        <PropertyInput
                          aria-label={`Token ${token}`}
                          placeholder="Default"
                          value={document.tokens[token] ?? ''}
                          onFocus={() => history.current.begin()}
                          onBlur={() => history.current.commit()}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (
                              value &&
                              !validStyleValue(
                                /^(radius-|space-|control-height)/.test(token) ? 'width' : 'color',
                                value,
                              )
                            )
                              return;
                            change((doc) => {
                              const tokens = { ...doc.tokens };
                              if (value) tokens[token] = value;
                              else delete tokens[token];
                              return { ...doc, tokens };
                            });
                          }}
                        />
                        <button
                          type="button"
                          aria-label={`Reset token ${token}`}
                          onClick={() =>
                            change((doc) => {
                              const tokens = { ...doc.tokens };
                              delete tokens[token];
                              return { ...doc, tokens };
                            })
                          }
                        >
                          ↺
                        </button>
                      </div>
                    </label>
                  ))}
                </div>
              </details>
              <div className="studio-footer-actions">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      download(
                        'exosnap-design-suggestions.css',
                        cssSuggestions(exportDocument(), [...registry.values()]),
                        'text/css',
                      );
                    } catch (error) {
                      setMessage(
                        `CSS export failed: ${error instanceof Error ? error.message : 'invalid document'}`,
                      );
                    }
                  }}
                >
                  Export CSS + source notes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    change((doc) => ({ ...doc, overrides: {}, tokens: {}, added: [] }));
                    select(null);
                  }}
                >
                  Reset all design changes
                </button>
              </div>
            </aside>
          )}
        </div>
        <datalist id="studio-token-values">
          {TOKEN_NAMES.map((token) => (
            <option key={token} value={`var(--exo-${token})`} />
          ))}
        </datalist>
      </div>
    </DesignContext.Provider>
  );
}
function historyReplace(url: URL) {
  window.history.replaceState(null, '', url);
}
