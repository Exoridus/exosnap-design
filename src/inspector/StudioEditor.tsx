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
import { flushSync } from 'react-dom';
import { createArchive } from './archive';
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
  preserveExperiment,
  readOriginalDraft,
  saveDraft,
  saveExperiment,
  uniqueExperimentName,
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
} from './document';
import { capturePNG, downloadBlob } from './capture';
import { tsxSuggestions } from './tsx';
import {
  approveTarget,
  deleteTarget,
  listTargets,
  saveTarget,
  type SavedTarget,
} from '../targets/persistence';
import { createTargetSnapshot, targetForEditing } from '../targets/model';
import { targetHandoff } from '../targets/handoff';
import { builtinTargets, featuredTargets } from '../targets/catalog';
import { serializeDocument } from './serialize';
import { clearDraftRecovery, readDraftRecovery, writeDraftRecovery } from './draftRecovery';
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
  /** Explicit development-state authoring; live application navigation stays separate. */
  sceneRevision?: number;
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

const authoredSignature = (document: DesignDocument) =>
  serializeDocument({ ...document, sources: undefined }, 0);
const fileStem = (name: string) => name.replace(/[^a-z0-9-]/gi, '-');
const restorationError = (document: DesignDocument) =>
  canRestoreDocument(document, document.storyId)
    ? `This experiment belongs to “${document.storyId}”. Open that story first.`
    : `The scene “${document.scene ? `${document.scene.surface}/${document.scene.scenario}` : document.composition}” is unavailable in this version.`;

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
  sceneRevision,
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
  const treeNavigation = useRef(false);
  const inspectorPanel = useRef<HTMLElement>(null);
  const focusInspector = useRef(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [registry, setRegistry] = useState(new Map<string, RegisteredElement>());
  const [ready, setReady] = useState(false);
  const hydratedStory = useRef<string | null>(null);
  const [status, setStatus] = useState('Draft');
  const [draftProtected, setDraftProtected] = useState(false);
  const [recoveringDraft, setRecoveringDraft] = useState(false);
  const draftRecoveryOperation = useRef<object | null>(null);
  const draftReadFailed = useRef(false);
  const pendingAutosave = useRef<{ document: DesignDocument; storyId: string } | null>(null);
  const saveRevision = useRef(0);
  const mounted = useRef(true);
  const activeGesture = useRef<(() => void) | null>(null);
  const [narrow, setNarrow] = useState(
    () => window.matchMedia?.('(max-width: 1100px)').matches ?? false,
  );
  const [panels, setPanels] = useState(() => ({
    layers: !(window.matchMedia?.('(max-width: 1100px)').matches ?? false),
    inspector: !(window.matchMedia?.('(max-width: 1100px)').matches ?? false),
  }));
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approvedBy, setApprovedBy] = useState('');
  const [criteriaError, setCriteriaError] = useState('');
  const approvalPanel = useRef<HTMLDivElement>(null);
  const approvalReturn = useRef<HTMLElement | null>(null);
  const importPanel = useRef<HTMLDivElement>(null);
  const importReturn = useRef<HTMLElement | null>(null);
  const toolbar = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const header = toolbar.current;
    if (!header) return;
    const measure = () =>
      header.parentElement?.style.setProperty(
        '--studio-toolbar-height',
        `${header.offsetHeight}px`,
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const query = window.matchMedia?.('(max-width: 1100px)');
    if (!query) return;
    const resize = () => {
      setNarrow(query.matches);
      if (query.matches) setPanels((old) => ({ ...old, layers: false }));
    };
    query.addEventListener('change', resize);
    return () => query.removeEventListener('change', resize);
  }, []);
  useEffect(() => {
    if (!approvalOpen) return;
    approvalReturn.current = window.document.activeElement as HTMLElement | null;
    approvalPanel.current?.querySelector('input')?.focus();
    return () => approvalReturn.current?.focus();
  }, [approvalOpen]);
  const [savedJSON, setSavedJSON] = useState('');
  const [experiments, setExperiments] = useState<SavedExperiment[]>([]);
  const [targets, setTargets] = useState<SavedTarget[]>([]);
  const [targetId, setTargetId] = useState('');
  const allTargets = [...builtinTargets, ...targets];
  const targetDocument = allTargets.find((item) => item.id === targetId)?.document;
  const builtinTarget = builtinTargets.some((item) => item.id === targetId);
  const targetIdRef = useRef(targetId);
  targetIdRef.current = targetId;
  const targetDocumentRef = useRef(targetDocument);
  targetDocumentRef.current = targetDocument;
  const [hasDraft, setHasDraft] = useState(false);
  const [pendingLegacy, setPendingLegacy] = useState<DesignDocument | null>(null);
  const [pendingRecovery, setPendingRecovery] = useState<DesignDocument | null>(null);
  const [recoveryUnreadable, setRecoveryUnreadable] = useState(false);
  const failedDrafts = useRef(new Map<string, DesignDocument>());
  const latestDraftWrites = useRef(new Map<string, DesignDocument>());
  const [failedDraftCount, setFailedDraftCount] = useState(0);
  const legacyDraft = useRef<DesignDocument | null>(null);
  const enabled =
    ready &&
    mode === 'lab' &&
    !pendingLegacy &&
    !pendingRecovery &&
    !recoveryUnreadable &&
    (controlled ?? localEnabled);
  const [capturing, setCapturing] = useState(false);
  const [cssText, setCSSText] = useState('');
  const autosaveSuppressed = useRef(false);
  const appliedForTransition = useRef(false);
  const draftLoadRevision = useRef(0);
  const sourceCache = useRef(new Map<string, EditableMetadata>());
  const pendingSourceCapture = useRef<DesignDocument | null>(null);
  const registryRef = useRef(registry);
  registryRef.current = registry;
  const snapshot = useCallback(
    (
      doc: DesignDocument,
      view?: DesignScene,
      kind?: DesignComposition,
      includeRenderedSources = true,
    ) => {
      const metadata = new Map<string, EditableMetadata>(
        includeRenderedSources
          ? registryRef.current
          : Object.entries(doc.sources ?? {}).map(([id, source]) => [id, { ...source, id }]),
      );
      const required = new Set([
        ...Object.keys(doc.overrides),
        ...doc.added.flatMap((item) => [item.id, item.parentId]),
      ]);
      for (const id of required) {
        const source =
          registryRef.current.get(id) ?? sourceCache.current.get(id) ?? metadata.get(id);
        if (source) {
          metadata.set(id, source);
          if (source.parentId) required.add(source.parentId);
        }
      }
      return snapshotDocument(doc, metadata.values(), view, kind);
    },
    [],
  );
  const portableSnapshot = useCallback(
    (doc: DesignDocument, view?: DesignScene, kind?: DesignComposition) =>
      parseDocument(JSON.stringify(snapshot(doc, view, kind))),
    [snapshot],
  );
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (
      !/^(?:PNG copied|PNG exported|Clipboard unavailable\. PNG downloaded|Share link copied\.|Named experiment saved|Target saved|Target removed|Target bundle exported|TSX exported|Draft duplicated|CSS declarations applied)/.test(
        message,
      )
    )
      return;
    const timer = setTimeout(() => setMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  useEffect(() => {
    if (!showImport) return;
    importReturn.current = window.document.activeElement as HTMLElement | null;
    importPanel.current?.querySelector('textarea')?.focus();
    return () => importReturn.current?.focus();
  }, [showImport]);
  const closeImport = () => {
    setShowImport(false);
    if (/^(Import failed|File could not be read|File is too large)/.test(message)) setMessage('');
  };
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({});
  const [rects, setRects] = useState<{ selected?: DOMRect; hovered?: DOMRect; frame?: DOMRect }>(
    {},
  );
  const surface = useRef<HTMLDivElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const dragLayer = useRef<string | null>(null);
  const current = useRef(document);
  current.current = document;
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
  const workspaceEpoch = useRef(0);
  if (modeRef.current !== mode) workspaceEpoch.current++;
  modeRef.current = mode;
  const viewIdentity = JSON.stringify({ globals, scene, composition });
  const viewIdentityRef = useRef(viewIdentity);
  viewIdentityRef.current = viewIdentity;
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const flushDraft = useCallback(async () => {
    const pending = pendingAutosave.current;
    if (!pending || draftReadFailed.current || autosaveSuppressed.current || activeGesture.current)
      return;
    pendingAutosave.current = null;
    const revision = ++saveRevision.current;
    latestDraftWrites.current.set(pending.storyId, pending.document);
    try {
      writeDraftRecovery(pending.document, pending.storyId);
    } catch {
      /* IndexedDB may still be available; preserve the in-memory snapshot on failure. */
    }
    try {
      await saveDraft(pending.document, pending.storyId);
      try {
        clearDraftRecovery(pending.storyId, pending.document);
      } catch {
        /* The successfully saved draft remains authoritative; retain any recovery copy. */
      }
      if (latestDraftWrites.current.get(pending.storyId) === pending.document)
        failedDrafts.current.delete(pending.storyId);
      if (mounted.current) setFailedDraftCount(failedDrafts.current.size);
      if (mounted.current && revision === saveRevision.current && !pendingAutosave.current) {
        setStatus('Draft autosaved');
        setHasDraft(true);
      }
    } catch {
      if (latestDraftWrites.current.get(pending.storyId) !== pending.document) return;
      failedDrafts.current.set(pending.storyId, pending.document);
      if (mounted.current) setFailedDraftCount(failedDrafts.current.size);
      if (revision !== saveRevision.current && mounted.current)
        setMessage(
          'An earlier draft could not be saved. Reopen that experiment to recover it, or download its recovery copy from Export before closing this tab.',
        );
      if (revision === saveRevision.current && !pendingAutosave.current)
        pendingAutosave.current = pending;
      if (mounted.current && revision === saveRevision.current) setStatus('Changes not saved');
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    const flush = () => {
      activeGesture.current?.();
      void flushDraft();
    };
    const visibility = () => {
      if (window.document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    window.document.addEventListener('visibilitychange', visibility);
    return () => {
      activeGesture.current?.();
      flush();
      mounted.current = false;
      window.removeEventListener('pagehide', flush);
      window.document.removeEventListener('visibilitychange', visibility);
    };
  }, [flushDraft]);
  useEffect(() => {
    if (mode !== 'lab') {
      activeGesture.current?.();
      void flushDraft();
    }
  }, [mode, flushDraft]);
  useEffect(() => {
    if (enabled && selected && !treeNavigation.current)
      setPanels((old) => ({ ...old, inspector: true, ...(narrow ? { layers: false } : {}) }));
    treeNavigation.current = false;
    if (!enabled) activeGesture.current?.();
  }, [enabled, selected, narrow]);
  useLayoutEffect(() => {
    if (!focusInspector.current || !enabled || !panels.inspector) return;
    focusInspector.current = false;
    inspectorPanel.current?.focus({ preventScroll: true });
  }, [enabled, panels.inspector, selected]);
  const togglePanel = (panel: 'layers' | 'inspector') =>
    setPanels((old) => ({
      ...old,
      [panel]: !old[panel],
      ...(narrow && !old[panel] ? { [panel === 'layers' ? 'inspector' : 'layers']: false } : {}),
    }));
  const setEnabled = (value: boolean) => {
    if (value && mode !== 'lab') onWorkspaceChange?.('lab');
    setLocalEnabled(value);
    onEnabledChange?.(value);
  };
  const register = useCallback((metadata: EditableMetadata, element: HTMLElement) => {
    sourceCache.current.set(metadata.id, metadata);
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
  const change = useCallback(
    (update: (doc: DesignDocument) => DesignDocument) => {
      const previous = current.current;
      const updated = update(previous);
      if (JSON.stringify(updated) === JSON.stringify(previous)) return;
      draftLoadRevision.current++;
      setHasDraft(true);
      autosaveSuppressed.current = draftReadFailed.current;
      legacyDraft.current = null;
      setPendingLegacy(null);
      // Development documents retain their authored initializer while the preview
      // runs. Explicit scene/view edits alone replace that reproduction context.
      const development = !!updated.development;
      const sceneChanged =
        JSON.stringify(updated.scene) !== JSON.stringify(previous.scene) ||
        updated.composition !== previous.composition;
      const renderedSceneMatches =
        updated.scene?.surface === sceneRef.current?.surface &&
        updated.scene?.scenario === sceneRef.current?.scenario &&
        updated.composition === compositionRef.current;
      const next = snapshot(
        {
          ...updated,
          globals:
            development && !sceneChanged
              ? updated.globals
              : createDocument(updated.storyId, globalsRef.current).globals,
        },
        development ? updated.scene : sceneRef.current,
        development ? updated.composition : compositionRef.current,
        !development || sceneChanged || renderedSceneMatches,
      );
      if (next.target) {
        const { approvedBy: _approvedBy, ...metadata } = next.target;
        next.target = { ...metadata, status: 'proposed' };
      }
      history.current.set(next);
      current.current = next;
      if (development && (sceneChanged || pendingSourceCapture.current === previous))
        pendingSourceCapture.current = next;
      setDocument(next);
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
    (input: DesignDocument, restoreView = true) => {
      if (!canRestoreDocument(input, storyId)) {
        setMessage(`Design could not be opened: ${restorationError(input)}`);
        return false;
      }
      const next = targetForEditing(withComposition(input));
      if (next.baseline !== BASELINE) {
        autosaveSuppressed.current = true;
        if (restoreView && modeRef.current !== 'lab') appliedForTransition.current = true;
        setPendingLegacy(next);
        setMessage('');
        return true;
      }
      legacyDraft.current = null;
      setPendingLegacy(null);
      setCriteriaError('');
      autosaveSuppressed.current = draftReadFailed.current;
      if (restoreView && modeRef.current !== 'lab') appliedForTransition.current = true;
      pendingSourceCapture.current = Object.keys(next.sources ?? {}).length === 0 ? next : null;
      history.current = new History(next);
      current.current = next;
      setDocument(next);
      setHasDraft(true);
      select(null);
      if (restoreView) restore(next);
      return true;
    },
    [restore, storyId],
  );
  useEffect(() => {
    let canceled = false;
    activeGesture.current?.();
    void flushDraft();
    saveRevision.current++;
    hydratedStory.current = null;
    setReady(false);
    setPendingRecovery(null);
    setRecoveryUnreadable(false);
    draftReadFailed.current = false;
    setDraftProtected(false);
    draftRecoveryOperation.current = null;
    setRecoveringDraft(false);
    pendingAutosave.current = null;
    pendingSourceCapture.current = null;
    select(null);
    legacyDraft.current = null;
    setPendingLegacy(null);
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
    if (shared) {
      try {
        const doc = decodeShare(shared);
        if (!canRestoreDocument(doc, storyId)) throw new Error(restorationError(doc));
        apply(doc);
        onWorkspaceChange?.('lab');
        if (doc.baseline === BASELINE) setHasDraft(true);
      } catch (error) {
        setMessage(
          `Shared design could not be opened: ${error instanceof Error ? error.message : 'Invalid document.'} The original link has been kept.`,
        );
      }
    }
    Promise.allSettled([
      loadDraft(storyId),
      listExperiments(),
      listTargets(),
      Promise.resolve().then(() => failedDrafts.current.get(storyId) ?? readDraftRecovery(storyId)),
    ])
      .then(([draftResult, experimentsResult, targetsResult, recoveryResult]) => {
        if (canceled) return;
        if (experimentsResult.status === 'fulfilled') setExperiments(experimentsResult.value);
        if (targetsResult.status === 'fulfilled') setTargets(targetsResult.value);
        const savedDraft = draftResult.status === 'fulfilled' ? draftResult.value : undefined;
        const unsupportedDraft = savedDraft && !canRestoreDocument(savedDraft, storyId);
        const draft = unsupportedDraft ? undefined : savedDraft;
        if (draftResult.status === 'rejected' || unsupportedDraft) {
          draftReadFailed.current = true;
          autosaveSuppressed.current = true;
          setDraftProtected(true);
          pendingAutosave.current = null;
        }
        if (
          unsupportedDraft ||
          [draftResult, experimentsResult, targetsResult].some(
            (result) => result.status === 'rejected',
          )
        )
          setStatus('Some local work is unavailable');
        if (
          draft &&
          !shared &&
          loadRevision === draftLoadRevision.current &&
          JSON.stringify(current.current) === JSON.stringify(initial)
        ) {
          setHasDraft(true);
          if (draft.baseline !== BASELINE) {
            // Merely visiting Current must neither open nor migrate a saved Lab draft.
            legacyDraft.current = draft;
            autosaveSuppressed.current = true;
            if (modeRef.current === 'lab') apply(draft);
          } else {
            apply(draft, modeRef.current === 'lab');
          }
        } else if (draft && authoredSignature(draft) !== authoredSignature(current.current)) {
          draftReadFailed.current = true;
          autosaveSuppressed.current = true;
          setDraftProtected(true);
          pendingAutosave.current = null;
        }
        if (recoveryResult.status === 'fulfilled' && recoveryResult.value) {
          const recovered = recoveryResult.value;
          if (!canRestoreDocument(recovered, storyId)) {
            setRecoveryUnreadable(true);
            autosaveSuppressed.current = true;
            pendingAutosave.current = null;
          } else if (!draft || authoredSignature(recovered) !== authoredSignature(draft)) {
            setPendingRecovery(recovered);
            setHasDraft(true);
            autosaveSuppressed.current = true;
            pendingAutosave.current = null;
          } else {
            try {
              clearDraftRecovery(storyId, recovered);
            } catch {
              /* Retain the matching copy if storage is unavailable. */
            }
          }
        } else if (
          recoveryResult.status === 'rejected' &&
          !(recoveryResult.reason instanceof DOMException)
        ) {
          setRecoveryUnreadable(true);
          autosaveSuppressed.current = true;
          pendingAutosave.current = null;
        }
      })
      .catch(() => {
        if (!canceled) setStatus('Storage unavailable');
      })
      .finally(() => {
        if (!canceled) {
          if (current.current === initial) {
            const next = snapshot(initial, initial.scene, initial.composition);
            history.current = new History(next);
            current.current = next;
            setDocument(next);
          }
          hydratedStory.current = storyId;
          setReady(true);
        }
      });
    return () => {
      canceled = true;
      activeGesture.current?.();
      void flushDraft();
      saveRevision.current++;
      hydratedStory.current = null;
    };
    // Story identity owns hydration; changing theme must not discard edits.
  }, [storyId, apply, flushDraft, snapshot]);
  useEffect(() => {
    const pending = pendingSourceCapture.current;
    if (!pending || !ready || mode !== 'lab') return;
    if (pending !== current.current) {
      pendingSourceCapture.current = null;
      return;
    }
    const incoming = createDocument(storyId, globals).globals;
    if (
      registry.size === 0 ||
      [...registry.values()].some((item) => !surface.current?.contains(item.element)) ||
      (scene !== undefined &&
        (pending.scene?.surface !== scene.surface || pending.scene?.scenario !== scene.scenario)) ||
      (composition !== undefined && pending.composition !== composition) ||
      pending.globals.theme !== incoming.theme ||
      pending.globals.accent !== incoming.accent ||
      pending.globals.locale !== incoming.locale
    )
      return;
    // Imports and authored scene changes acquire mappings only after their own
    // composition has rendered and its previous registrations have detached.
    // Native windows may resize after restore; mappings must retain the saved view.
    // Later preview registrations cannot rewrite it.
    pendingSourceCapture.current = null;
    const next = snapshot(pending, pending.scene, pending.composition);
    current.current = next;
    history.current.current = next;
    setDocument(next);
  }, [
    ready,
    mode,
    document,
    registry,
    scene,
    composition,
    storyId,
    globals.theme,
    globals.accent,
    globals.locale,
    globals.width,
    globals.height,
    snapshot,
  ]);
  const appliedViewRevision = useRef(viewRevision);
  const appliedSceneRevision = useRef(sceneRevision);
  useEffect(() => {
    const explicit = sceneRevision !== undefined && sceneRevision !== appliedSceneRevision.current;
    appliedSceneRevision.current = sceneRevision;
    if (!explicit || !ready || mode !== 'lab' || !scene || !current.current.development) return;
    change((doc) => ({ ...doc, scene, composition }));
  }, [sceneRevision, ready, mode, scene, composition, change]);
  useEffect(() => {
    const explicitViewChange =
      viewRevision !== undefined && viewRevision !== appliedViewRevision.current;
    appliedViewRevision.current = viewRevision;
    if (
      !ready ||
      hydratedStory.current !== storyId ||
      mode !== 'lab' ||
      previousMode.current !== mode ||
      pendingLegacy
    )
      return;
    if (!explicitViewChange && viewRevision !== undefined) return;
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
    if (pendingRecovery || recoveryUnreadable) return;
    if (
      !ready ||
      hydratedStory.current !== storyId ||
      mode !== 'lab' ||
      pendingLegacy ||
      autosaveSuppressed.current ||
      activeGesture.current
    )
      return;
    if (!document.name.trim()) {
      setStatus('Enter an experiment name');
      return;
    }
    try {
      pendingAutosave.current = {
        document: parseDocument(JSON.stringify(document)),
        storyId,
      };
    } catch {
      setStatus('Changes not saved');
      return;
    }
    try {
      writeDraftRecovery(pendingAutosave.current!.document, storyId);
    } catch {
      /* Primary storage still gets a save attempt. */
    }
    setStatus('Saving draft…');
    const timer = setTimeout(() => {
      void flushDraft();
    }, 450);
    return () => clearTimeout(timer);
  }, [
    document,
    ready,
    mode,
    pendingLegacy,
    pendingRecovery,
    recoveryUnreadable,
    storyId,
    flushDraft,
  ]);
  useEffect(() => {
    if (!ready || hydratedStory.current !== storyId) return;
    if (previousMode.current === mode) return;
    previousMode.current = mode;
    select(null);
    setHovered(null);
    setCriteriaError('');
    setMessage('');
    if (mode === 'lab') {
      if (appliedForTransition.current) appliedForTransition.current = false;
      else if (legacyDraft.current) apply(legacyDraft.current);
      else if (hasDraft) {
        setPendingLegacy(null);
        restore(current.current);
      } else {
        const next = snapshot(
          createDocument(storyId, globals),
          sceneRef.current,
          compositionRef.current,
        );
        apply(next, false);
      }
    } else {
      setPendingLegacy(null);
      if (mode === 'targets' && targetDocument) restore(targetDocument);
    }
  }, [mode, apply, restore, hasDraft, targetDocument, storyId, globals, ready, snapshot]);
  const baselineDocument = withComposition(createDocument(storyId, globals), scene, composition);
  const activeDocument =
    mode === 'current'
      ? baselineDocument
      : mode === 'targets'
        ? (targetDocument ?? baselineDocument)
        : document;
  const exportDocument = () =>
    mode === 'current'
      ? portableSnapshot(activeDocument, sceneRef.current, compositionRef.current)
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
      const name = `${fileStem(activeDocument.name)}-${activeDocument.scene?.surface ?? 'design'}-${activeDocument.globals.theme}-${activeDocument.globals.locale}${selection ? '-component' : '-application'}.png`;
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
  const exportTargetBundle = async () => {
    if (!targetDocument) return;
    const snapshot = parseDocument(JSON.stringify(targetDocument));
    const startingTargetId = targetId;
    const startingTarget = targetDocument;
    const startingEpoch = workspaceEpoch.current;
    let expectedView = viewIdentityRef.current;
    const validateSnapshot = () => {
      if (
        modeRef.current !== 'targets' ||
        workspaceEpoch.current !== startingEpoch ||
        targetIdRef.current !== startingTargetId ||
        targetDocumentRef.current !== startingTarget ||
        viewIdentityRef.current !== expectedView
      )
        throw new Error('The selected Target or view changed before its screenshot was captured');
    };
    setCapturing(true);
    setMessage('Preparing Target files…');
    try {
      await window.document.fonts?.ready;
      validateSnapshot();
      flushSync(() => restore(snapshot));
      expectedView = viewIdentityRef.current;
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      const viewport = surface.current?.querySelector<HTMLElement>(
        '[data-testid="desktop-viewport"]',
      );
      if (!viewport)
        throw new Error('The saved Target is not visible. Reopen it in Targets and retry.');
      const screenshot = await capturePNG(viewport, {
        validateSnapshot: () => {
          validateSnapshot();
          // Native auxiliary windows can size themselves while the initializer
          // settles. Reapply the saved canvas without restarting that state,
          // immediately before capture copies the DOM and computed styles.
          flushSync(() => restore(snapshot, { resetRuntime: false }));
          expectedView = viewIdentityRef.current;
          if (
            viewport.offsetWidth !== Math.round(snapshot.globals.width) ||
            viewport.offsetHeight !== Math.round(snapshot.globals.height)
          )
            throw new Error('The rendered Target does not match its saved logical dimensions');
        },
      });
      const archive = await createArchive([
        { name: 'design.json', data: serializeDocument(snapshot) },
        { name: 'Design.tsx', data: tsxSuggestions(snapshot) },
        { name: 'screenshot.png', data: screenshot.blob },
        { name: 'HANDOFF.md', data: targetHandoff(snapshot) },
      ]);
      downloadBlob(archive, `${fileStem(snapshot.name)}-target.zip`);
      setMessage('Target bundle exported.');
    } catch (error) {
      setMessage(
        `Target export failed: ${error instanceof Error ? error.message : 'unknown error'}. Reopen the Target and retry.`,
      );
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
    activeGesture.current?.();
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
    activeGesture.current?.();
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
      (event.target instanceof HTMLElement &&
        event.target.closest('input,textarea,select,[contenteditable]'))
    )
      return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (activeGesture.current) return;
    else if (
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
    if (!node || !selected) return;
    event.preventDefault();
    event.stopPropagation();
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
    pendingAutosave.current = null;
    const move = (e: globalThis.PointerEvent) => {
      const delta = { x: e.clientX - start.x, y: e.clientY - start.y };
      if (handle === 'move') {
        const parent = node.parentId ? registry.get(node.parentId) : undefined;
        const free = parent?.layout === 'free';
        patch(selected, {
          style: free
            ? {
                position: 'absolute',
                left: e.altKey
                  ? (parseFloat(computed.left) || 0) + delta.x / scale
                  : Math.round(((parseFloat(computed.left) || 0) + delta.x / scale) / 8) * 8,
                top: e.altKey
                  ? (parseFloat(computed.top) || 0) + delta.y / scale
                  : Math.round(((parseFloat(computed.top) || 0) + delta.y / scale) / 8) * 8,
              }
            : {
                marginLeft: e.altKey
                  ? left + delta.x / scale
                  : Math.round((left + delta.x / scale) / 8) * 8,
                marginTop: e.altKey
                  ? top + delta.y / scale
                  : Math.round((top + delta.y / scale) / 8) * 8,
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
    const finish = (cancel = false) => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', end);
      target.removeEventListener('pointercancel', cancelGesture);
      target.removeEventListener('lostpointercapture', cancelGesture);
      window.removeEventListener('keydown', escape, true);
      activeGesture.current = null;
      const next = cancel ? history.current.cancel() : history.current.commit();
      current.current = next;
      try {
        pendingAutosave.current = {
          document: parseDocument(JSON.stringify(next)),
          storyId,
        };
      } catch {
        pendingAutosave.current = null;
      }
      setGuides({});
      setDocument({ ...next });
      if (target.hasPointerCapture?.(event.pointerId))
        target.releasePointerCapture(event.pointerId);
    };
    const end = () => finish();
    const cancelGesture = () => finish(true);
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      finish(true);
    };
    activeGesture.current = cancelGesture;
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', cancelGesture);
    target.addEventListener('lostpointercapture', cancelGesture);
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
    if (pendingRecovery || recoveryUnreadable) {
      setMessage(
        'Restore or discard the available recovery copy before importing another experiment.',
      );
      return;
    }
    try {
      const next = parseDocument(text);
      if (!canRestoreDocument(next, storyId)) throw new Error(restorationError(next));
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
      setMessage(`Import failed: ${error instanceof Error ? error.message : 'invalid document'}`);
    }
  };
  const retrySavedDraft = async () => {
    if (
      draftRecoveryOperation.current ||
      !ready ||
      modeRef.current !== 'lab' ||
      pendingLegacy ||
      pendingRecovery ||
      recoveryUnreadable
    )
      return;
    activeGesture.current?.();
    const operation = {};
    draftRecoveryOperation.current = operation;
    setRecoveringDraft(true);
    const revision = ++draftLoadRevision.current;
    const startingDocument = current.current;
    const startingLegacy = legacyDraft.current;
    const startingEpoch = workspaceEpoch.current;
    const startingView = viewIdentityRef.current;
    const isCurrent = () =>
      mounted.current &&
      draftRecoveryOperation.current === operation &&
      hydratedStory.current === storyId &&
      draftLoadRevision.current === revision &&
      current.current === startingDocument &&
      legacyDraft.current === startingLegacy &&
      workspaceEpoch.current === startingEpoch &&
      viewIdentityRef.current === startingView;
    try {
      const saved = await loadDraft(storyId);
      if (!isCurrent()) return;
      if (saved && !canRestoreDocument(saved, storyId))
        throw new Error('This saved draft belongs to an unavailable composition.');
      if (saved && hasDraft && authoredSignature(saved) !== authoredSignature(startingDocument)) {
        const all = await preserveExperiment(parseDocument(JSON.stringify(startingDocument)));
        if (!isCurrent()) return;
        setExperiments(all);
      }
      draftReadFailed.current = false;
      autosaveSuppressed.current = false;
      setDraftProtected(false);
      if (saved) apply(saved);
      else if (hasDraft) {
        const next = { ...startingDocument };
        history.current.current = next;
        current.current = next;
        setDocument(next);
      }
      setStatus(saved ? 'Saved draft restored' : 'No saved draft found');
      setMessage('');
    } catch (error) {
      if (isCurrent())
        setMessage(
          `Saved draft could not be restored: ${error instanceof Error ? error.message : 'storage unavailable'}. The original and current work have been kept.`,
        );
    } finally {
      if (draftRecoveryOperation.current === operation) {
        draftRecoveryOperation.current = null;
        if (mounted.current) setRecoveringDraft(false);
      }
    }
  };
  const replaceSavedDraft = async () => {
    if (
      draftRecoveryOperation.current ||
      !ready ||
      modeRef.current !== 'lab' ||
      pendingLegacy ||
      pendingRecovery ||
      recoveryUnreadable
    )
      return;
    activeGesture.current?.();
    const operation = {};
    draftRecoveryOperation.current = operation;
    setRecoveringDraft(true);
    const revision = ++draftLoadRevision.current;
    const startingDocument = current.current;
    const startingEpoch = workspaceEpoch.current;
    const isCurrent = () =>
      mounted.current &&
      draftRecoveryOperation.current === operation &&
      hydratedStory.current === storyId &&
      draftLoadRevision.current === revision &&
      current.current === startingDocument &&
      workspaceEpoch.current === startingEpoch;
    try {
      const replacement = parseDocument(JSON.stringify(startingDocument));
      const recovery = readDraftRecovery(storyId);
      saveRevision.current++;
      await saveDraft(replacement, storyId);
      if (!isCurrent()) return;
      try {
        clearDraftRecovery(storyId, recovery ?? replacement);
      } catch {
        /* Retain recovery bytes if storage is unavailable after the primary save. */
      }
      latestDraftWrites.current.set(storyId, replacement);
      failedDrafts.current.delete(storyId);
      setFailedDraftCount(failedDrafts.current.size);
      draftReadFailed.current = false;
      autosaveSuppressed.current = false;
      pendingAutosave.current = null;
      setDraftProtected(false);
      setHasDraft(true);
      setStatus('Draft autosaved');
      setMessage('');
    } catch (error) {
      if (isCurrent())
        setMessage(
          `Saved draft was kept: ${error instanceof Error ? error.message : 'storage unavailable'}.`,
        );
    } finally {
      if (draftRecoveryOperation.current === operation) {
        draftRecoveryOperation.current = null;
        if (mounted.current) setRecoveringDraft(false);
      }
    }
  };
  const tokens = Object.fromEntries(
    Object.entries(activeDocument.tokens).map(([key, value]) => [
      `--exo-${key.replace(/^--exo-/, '')}`,
      value,
    ]),
  ) as CSSProperties;
  const dirty = savedJSON !== authoredSignature(document);
  return (
    <DesignContext.Provider value={context}>
      <div
        className={`studio-editor ${enabled ? 'is-editing' : 'is-preview'}`}
        onKeyDown={handleKeys}
        tabIndex={-1}
        data-testid="studio-editor"
        data-workspace={mode}
      >
        <header
          ref={toolbar}
          className="studio-editor-toolbar"
          role="group"
          aria-label="Authoring toolbar"
        >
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
                  const next = allTargets.find((item) => item.id === event.target.value);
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
                <optgroup label="v0.12 development Targets">
                  {builtinTargets
                    .filter((item) => canRestoreDocument(item.document, storyId))
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.group} · {item.document.name.replace('v0.12 · ', '')}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Saved on this device">
                  {targets
                    .filter((item) => canRestoreDocument(item.document, storyId))
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.document.name} ·{' '}
                        {item.document.scene?.surface ?? item.document.storyId}
                      </option>
                    ))}
                </optgroup>
              </select>
              <button
                type="button"
                disabled={!ready || !targetDocument || !!pendingRecovery || recoveryUnreadable}
                onClick={async () => {
                  if (!targetDocument) return;
                  const revision = draftLoadRevision.current;
                  const startingEpoch = workspaceEpoch.current;
                  const startingDocument = current.current;
                  const startingLegacy = legacyDraft.current;
                  const startingTarget = targetDocument;
                  const startingTargetId = targetId;
                  const startingView = viewIdentityRef.current;
                  try {
                    const previous = legacyDraft.current ?? current.current;
                    if (hasDraft)
                      setExperiments(
                        await preserveExperiment(
                          previous.baseline === BASELINE
                            ? portableSnapshot(previous, previous.scene, previous.composition)
                            : previous,
                        ),
                      );
                    if (
                      revision !== draftLoadRevision.current ||
                      workspaceEpoch.current !== startingEpoch ||
                      modeRef.current !== 'targets' ||
                      current.current !== startingDocument ||
                      legacyDraft.current !== startingLegacy ||
                      targetIdRef.current !== startingTargetId ||
                      targetDocumentRef.current !== startingTarget ||
                      viewIdentityRef.current !== startingView
                    )
                      return;
                    draftLoadRevision.current++;
                    apply(structuredClone(startingTarget));
                    setSavedJSON('');
                    setEnabled(true);
                  } catch (error) {
                    setMessage(
                      `Cannot open the Target in Lab: ${error instanceof Error ? error.message : 'saving failed'}. Export your current work first.`,
                    );
                  }
                }}
              >
                Open target in Lab
              </button>
              {targetDocument && (
                <span className="studio-target-status" aria-label="Target review state">
                  {targetDocument.target?.status === 'approved' ? 'Approved' : 'Proposed'}
                </span>
              )}
              <ToolbarPopover label="Target options" caption="Target" closeOnAction>
                <div className="studio-export-actions">
                  <button
                    type="button"
                    disabled={
                      builtinTarget ||
                      !targetDocument ||
                      targetDocument.target?.status === 'approved'
                    }
                    title={
                      builtinTarget
                        ? 'Open in Lab and save your own snapshot before recording approval.'
                        : undefined
                    }
                    onClick={() => {
                      setApprovedBy('');
                      setApprovalOpen(true);
                    }}
                  >
                    Record approval…
                  </button>
                  <button
                    type="button"
                    disabled={!targetDocument}
                    onClick={() => {
                      if (targetDocument)
                        download(
                          `${fileStem(targetDocument.name)}-handoff.md`,
                          targetHandoff(targetDocument),
                          'text/markdown',
                        );
                    }}
                  >
                    Export handoff
                  </button>
                  <button
                    type="button"
                    disabled={!targetDocument || builtinTarget}
                    title={
                      builtinTarget
                        ? 'Bundled reference Targets are read-only. Saved copies can be removed.'
                        : undefined
                    }
                    onClick={async () => {
                      try {
                        setTargets(await deleteTarget(targetId));
                        setTargetId('');
                        setMessage('Target removed. Its Lab draft and Current remain available.');
                      } catch {
                        setMessage(
                          'Target could not be removed. Retry or export it before removing.',
                        );
                      }
                    }}
                  >
                    Delete target
                  </button>
                </div>
              </ToolbarPopover>
            </div>
          ) : (
            toolbarNavigation
          )}
          {activeDocument.development && (
            <span
              className="studio-development-reference"
              title={`Native development source ${activeDocument.development.sourceCommit}; accepted Current remains v0.11.`}
            >
              v0.12 development
            </span>
          )}
          <div className="studio-toolbar-spacer" />
          {mode === 'lab' && (
            <span className="studio-draft-status" title="Local draft status">
              {draftProtected
                ? 'Saved draft is protected'
                : dirty
                  ? status
                  : 'Named experiment saved'}
              {!draftProtected && status === 'Changes not saved' && (
                <button type="button" onClick={() => void flushDraft()}>
                  Retry save
                </button>
              )}
              {draftProtected && (
                <span className="studio-recovery-help">
                  <button
                    type="button"
                    disabled={
                      recoveringDraft || !!pendingLegacy || !!pendingRecovery || recoveryUnreadable
                    }
                    onClick={() => void retrySavedDraft()}
                  >
                    Retry saved draft
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        download(
                          `${fileStem(storyId)}-original-draft.json`,
                          await readOriginalDraft(storyId),
                          'application/json',
                        );
                      } catch (error) {
                        setMessage(
                          `The original draft could not be downloaded: ${error instanceof Error ? error.message : 'storage unavailable'}. Keep the draft and retry.`,
                        );
                      }
                    }}
                  >
                    Download original draft
                  </button>
                  <button
                    type="button"
                    disabled={
                      recoveringDraft || !!pendingLegacy || !!pendingRecovery || recoveryUnreadable
                    }
                    onClick={() => void replaceSavedDraft()}
                  >
                    Replace saved draft
                  </button>
                  Save this experiment separately or download the original before replacing it.
                </span>
              )}
            </span>
          )}
          {toolbarView && (
            <ToolbarPopover label="View settings" caption="View">
              {mode === 'targets' && toolbarNavigation}
              {toolbarView}
              {enabled && (
                <div className="studio-panel-options" role="group" aria-label="Editing panels">
                  <span>Panels</span>
                  <button
                    type="button"
                    aria-pressed={panels.layers}
                    onClick={() => togglePanel('layers')}
                  >
                    Layers
                  </button>
                  <button
                    type="button"
                    aria-pressed={panels.inspector}
                    onClick={() => togglePanel('inspector')}
                  >
                    Inspector
                  </button>
                </div>
              )}
            </ToolbarPopover>
          )}
          <ToolbarPopover label="Export options" caption="Export" closeOnAction>
            <div className="studio-export-actions">
              {failedDraftCount > 0 &&
                [...failedDrafts.current.entries()].map(([key, recovered]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      download(
                        `${fileStem(recovered.name)}-recovery.json`,
                        serializeDocument(recovered),
                        'application/json',
                      )
                    }
                  >
                    Recovery: {recovered.name}
                  </button>
                ))}
              {mode === 'targets' && (
                <button
                  type="button"
                  disabled={!targetDocument || capturing}
                  onClick={() => void exportTargetBundle()}
                >
                  Export target bundle
                </button>
              )}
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
                      serializeDocument(exportDocument()),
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
              <button type="button" onClick={() => setShowImport(!showImport)}>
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
                  disabled={!ready || !!pendingRecovery || recoveryUnreadable}
                  onClick={async () => {
                    const revision = draftLoadRevision.current;
                    const startingMode = modeRef.current;
                    const startingEpoch = workspaceEpoch.current;
                    const startingDocument = current.current;
                    const startingLegacy = legacyDraft.current;
                    const startingView = viewIdentityRef.current;
                    try {
                      const previous = legacyDraft.current ?? current.current;
                      if (hasDraft)
                        setExperiments(
                          await preserveExperiment(
                            previous.baseline === BASELINE
                              ? portableSnapshot(previous, previous.scene, previous.composition)
                              : previous,
                          ),
                        );
                      if (
                        revision !== draftLoadRevision.current ||
                        modeRef.current !== startingMode ||
                        workspaceEpoch.current !== startingEpoch ||
                        current.current !== startingDocument ||
                        legacyDraft.current !== startingLegacy ||
                        viewIdentityRef.current !== startingView
                      )
                        return;
                      legacyDraft.current = null;
                      setPendingLegacy(null);
                      autosaveSuppressed.current = draftReadFailed.current;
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
                    } catch (error) {
                      setMessage(
                        `Cannot start a new experiment: ${error instanceof Error ? error.message : 'saving failed'}. Export your current work first.`,
                      );
                    }
                  }}
                >
                  New from Current
                </button>
              )}
            </div>
          )}
        </header>
        {approvalOpen && targetDocument && (
          <div className="studio-modal-backdrop">
            <div
              className="studio-approval-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="Approve Target"
              ref={approvalPanel}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  event.stopPropagation();
                  setApprovalOpen(false);
                }
                if (event.key === 'Tab') {
                  const controls = approvalPanel.current?.querySelectorAll<HTMLElement>(
                    'input,button:not(:disabled)',
                  );
                  if (!controls?.length) return;
                  const first = controls[0],
                    last = controls[controls.length - 1];
                  if (event.shiftKey && window.document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                  } else if (!event.shiftKey && window.document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                  }
                }
              }}
            >
              <h2>Approve “{targetDocument.name}”</h2>
              <p>
                Record the maintainer’s acceptance of this snapshot. Current advances after the
                native change is implemented and accepted.
              </p>
              <label>
                Maintainer name
                <input
                  aria-label="Approving maintainer"
                  value={approvedBy}
                  maxLength={100}
                  onChange={(event) => setApprovedBy(event.target.value)}
                />
              </label>
              <div className="studio-dialog-actions">
                <button type="button" onClick={() => setApprovalOpen(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!approvedBy.trim()}
                  onClick={async () => {
                    try {
                      setTargets(await approveTarget(targetId, approvedBy));
                      setApprovalOpen(false);
                    } catch (error) {
                      setMessage(
                        `Approval could not be saved: ${error instanceof Error ? error.message : 'storage unavailable'}`,
                      );
                    }
                  }}
                >
                  Approve snapshot
                </button>
              </div>
            </div>
          </div>
        )}
        {mode === 'lab' && (pendingRecovery || recoveryUnreadable) && (
          <div className="studio-notice studio-recovery" role="status" aria-label="Draft recovery">
            <span>
              {pendingRecovery
                ? `A recovery copy of “${pendingRecovery.name}” is available.`
                : 'A recovery copy could not be opened. Download it before discarding it.'}
            </span>
            {pendingRecovery && (
              <button
                type="button"
                onClick={() => {
                  const recovered = pendingRecovery;
                  setPendingRecovery(null);
                  setRecoveryUnreadable(false);
                  autosaveSuppressed.current = draftReadFailed.current;
                  apply(recovered);
                  setEnabled(true);
                }}
              >
                Restore recovery
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                try {
                  const json = pendingRecovery
                    ? serializeDocument(pendingRecovery)
                    : localStorage.getItem(`exosnap-design:v1:recovery:${storyId}`);
                  if (json) download('exosnap-recovery.json', json, 'application/json');
                } catch {
                  setMessage('The recovery copy could not be read. Keep this tab open and retry.');
                }
              }}
            >
              Download recovery
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  clearDraftRecovery(storyId);
                  failedDrafts.current.delete(storyId);
                  setFailedDraftCount(failedDrafts.current.size);
                  setPendingRecovery(null);
                  setRecoveryUnreadable(false);
                  autosaveSuppressed.current = draftReadFailed.current;
                  setDocument({ ...current.current });
                } catch {
                  setMessage(
                    'The recovery copy could not be discarded. Keep this tab open and retry.',
                  );
                }
              }}
            >
              Discard recovery copy
            </button>
          </div>
        )}
        {mode !== 'current' && pendingLegacy && !pendingRecovery && !recoveryUnreadable && (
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
        {message && (
          <div className="studio-notice studio-feedback" role="status" aria-label="Studio status">
            {message}
            <button type="button" aria-label="Dismiss notification" onClick={() => setMessage('')}>
              ×
            </button>
          </div>
        )}
        {showImport && (
          <div
            className="studio-import"
            ref={importPanel}
            role="group"
            aria-label="Import design"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                closeImport();
              }
            }}
          >
            <label>
              Paste an experiment JSON
              <textarea
                aria-label="Experiment JSON"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
              />
            </label>
            <input
              type="file"
              aria-label="Choose a design JSON file"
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
        )}
        <div
          className="studio-editor-body"
          data-layers={enabled && panels.layers}
          data-inspector={enabled && panels.inspector}
        >
          {enabled && panels.layers && (
            <aside className="studio-layer-panel" aria-label="Layers">
              <div className="studio-panel-heading">
                Layers <span>{registry.size}</span>
                <button
                  type="button"
                  aria-label="Hide layers"
                  onClick={() => togglePanel('layers')}
                >
                  ×
                </button>
              </div>
              <p className="studio-panel-hint">
                Select on canvas. Drag siblings to reorder; drop additions on a container to move.
              </p>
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
                      aria-level={depth + 1}
                      tabIndex={selected === item.id || (!selected && item === layers[0]) ? 0 : -1}
                      key={item.id}
                      className="studio-layer"
                      style={{ paddingLeft: 12 + depth * 12 }}
                      draggable
                      onKeyDown={(event) => {
                        const index = layers.findIndex((layer) => layer.id === item.id);
                        const next =
                          event.key === 'ArrowDown'
                            ? layers[Math.min(layers.length - 1, index + 1)]
                            : event.key === 'ArrowUp'
                              ? layers[Math.max(0, index - 1)]
                              : event.key === 'Home'
                                ? layers[0]
                                : event.key === 'End'
                                  ? layers.at(-1)
                                  : event.key === 'ArrowLeft'
                                    ? layers.find((layer) => layer.id === item.parentId)
                                    : event.key === 'ArrowRight'
                                      ? layers.find((layer) => layer.parentId === item.id)
                                      : undefined;
                        if (
                          ![
                            'ArrowDown',
                            'ArrowUp',
                            'ArrowLeft',
                            'ArrowRight',
                            'Home',
                            'End',
                          ].includes(event.key)
                        )
                          return;
                        event.preventDefault();
                        event.stopPropagation();
                        if (next) {
                          treeNavigation.current = next.id !== selected;
                          select(next.id);
                          const buttons =
                            event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                              '[role="treeitem"]',
                            );
                          buttons?.[layers.indexOf(next)]?.focus();
                          next.element.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
                        }
                      }}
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
                        else
                          setMessage(
                            'This move is not supported. Move added Lab components into a compatible container; product-owned layers keep their parent.',
                          );
                        dragLayer.current = null;
                      }}
                      onClick={(event) => {
                        treeNavigation.current = false;
                        focusInspector.current = narrow && event.detail === 0;
                        select(item.id);
                        setPanels((old) => ({
                          ...old,
                          inspector: true,
                          ...(narrow ? { layers: false } : {}),
                        }));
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
                      setSavedJSON(authoredSignature(document));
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
                <details className="studio-target-intent">
                  <summary>Target handoff</summary>
                  <label>
                    Intended change
                    <textarea
                      aria-label="Target intent"
                      maxLength={2000}
                      value={document.target?.intent ?? ''}
                      onChange={(event) =>
                        change((doc) => ({
                          ...doc,
                          target: {
                            ...(doc.target ?? createTargetSnapshot(doc).target!),
                            status: 'proposed',
                            intent: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label>
                    Acceptance criteria
                    <textarea
                      aria-label="Target acceptance criteria"
                      aria-invalid={!!criteriaError}
                      aria-describedby={criteriaError ? 'studio-criteria-error' : undefined}
                      placeholder="One criterion per line"
                      key={document.target?.acceptanceCriteria.join('\n') ?? ''}
                      defaultValue={document.target?.acceptanceCriteria.join('\n') ?? ''}
                      onChange={() => setCriteriaError('')}
                      onBlur={(event) => {
                        const criteria = event.target.value
                          .split('\n')
                          .filter((line) => line.trim());
                        if (criteria.length > 30) {
                          setCriteriaError(
                            'Use at most 30 acceptance criteria. Your text is retained; these changes have not been applied.',
                          );
                          return;
                        }
                        const longLine = criteria.findIndex((line) => line.length > 1000);
                        if (longLine !== -1) {
                          setCriteriaError(
                            `Criterion ${longLine + 1} exceeds 1,000 characters. Shorten it to apply these changes; your text is retained.`,
                          );
                          return;
                        }
                        setCriteriaError('');
                        change((doc) => ({
                          ...doc,
                          target: {
                            ...(doc.target ?? createTargetSnapshot(doc).target!),
                            status: 'proposed',
                            acceptanceCriteria: criteria,
                          },
                        }));
                      }}
                    />
                    {criteriaError && (
                      <span id="studio-criteria-error" className="studio-field-error" role="alert">
                        {criteriaError}
                      </span>
                    )}
                  </label>
                </details>
                <button
                  type="button"
                  disabled={!ready || !!criteriaError}
                  onClick={async () => {
                    try {
                      const snapshot = createTargetSnapshot(exportDocument());
                      const all = await saveTarget(snapshot);
                      setTargets(all);
                      setTargetId(all.at(-1)!.id);
                      setMessage(
                        'Target saved on this device. View it in Targets; Current keeps its released design.',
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
                        name: uniqueExperimentName(
                          document.name,
                          experiments.map((item) => item.name),
                        ),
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
                    const revision = ++draftLoadRevision.current;
                    const startingDocument = current.current;
                    const startingEpoch = workspaceEpoch.current;
                    saveRevision.current++;
                    try {
                      const recovery = readDraftRecovery(storyId);
                      await discardDraft(storyId);
                      if (
                        revision !== draftLoadRevision.current ||
                        current.current !== startingDocument ||
                        hydratedStory.current !== storyId
                      ) {
                        if (hydratedStory.current === storyId) {
                          autosaveSuppressed.current = draftReadFailed.current;
                          pendingAutosave.current = {
                            document: portableSnapshot(
                              current.current,
                              sceneRef.current,
                              compositionRef.current,
                            ),
                            storyId,
                          };
                          void flushDraft();
                        }
                        return;
                      }
                      clearDraftRecovery(
                        storyId,
                        recovery ??
                          portableSnapshot(
                            startingDocument,
                            sceneRef.current,
                            compositionRef.current,
                          ),
                      );
                      latestDraftWrites.current.delete(storyId);
                      failedDrafts.current.delete(storyId);
                      setFailedDraftCount(failedDrafts.current.size);
                      draftReadFailed.current = false;
                      setDraftProtected(false);
                      pendingAutosave.current = null;
                      const next = createDocument(storyId, globals);
                      history.current = new History(next);
                      current.current = next;
                      setDocument(next);
                      setHasDraft(false);
                      setSavedJSON('');
                      select(null);
                      if (workspaceEpoch.current === startingEpoch) onWorkspaceChange?.('current');
                      setMessage('');
                    } catch {
                      if (hydratedStory.current === storyId)
                        autosaveSuppressed.current = draftReadFailed.current;
                      setMessage(
                        'Draft could not be discarded: storage unavailable. Export your work or retry.',
                      );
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
                    if (item && apply(item.document)) {
                      setSavedJSON(authoredSignature(targetForEditing(item.document)));
                    }
                    e.target.value = '';
                  }}
                >
                  <option value="" disabled>
                    Open a saved experiment…
                  </option>
                  {experiments
                    .filter(
                      (item) =>
                        item.storyId === storyId ||
                        (storyId === 'windows-application--live' && item.document.scene),
                    )
                    .map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>
              </div>
            </aside>
          )}
          <div
            className="studio-canvas"
            ref={surface}
            inert={capturing}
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
            {mode === 'targets' && !targetDocument ? (
              <section className="studio-target-empty">
                <h2>v0.12 design targets</h2>
                <p>
                  Review a workflow, explore its states, then open a copy in Lab. Current keeps the
                  released v0.11 reference.
                </p>
                <div className="studio-target-catalog">
                  {featuredTargets.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        const next = builtinTargets.find((target) => target.id === item.id);
                        if (!next || !canRestoreDocument(next.document, storyId)) return;
                        setTargetId(next.id);
                        restore(next.document);
                      }}
                    >
                      <strong>{item.title}</strong>
                      <span>{item.description}</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  ))}
                </div>
                <p className="studio-target-catalog-note">
                  Proposed targets · Native source 6eeebec · Browser simulations · Visual acceptance
                  pending
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onWorkspaceChange?.('lab');
                    setEnabled(true);
                  }}
                >
                  Open Lab
                </button>
              </section>
            ) : (
              children
            )}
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
          {enabled && panels.inspector && (
            <aside
              ref={inspectorPanel}
              className="studio-property-panel"
              aria-label="Design inspector"
              tabIndex={-1}
            >
              <div className="studio-panel-heading">
                Inspector{' '}
                <button
                  type="button"
                  aria-label="Hide inspector"
                  onClick={() => togglePanel('inspector')}
                >
                  ×
                </button>
              </div>
              {node ? (
                <>
                  <nav className="studio-breadcrumbs" aria-label="Selection hierarchy">
                    {crumbs.map((item) => (
                      <button key={item.id} type="button" onClick={() => select(item.id)}>
                        {item.name}
                      </button>
                    ))}
                  </nav>
                  <h2>{node.name}</h2>
                  <code className="studio-source">
                    {node.source ?? 'Source mapping unavailable'}
                  </code>
                  <code className="studio-stable-id">{node.id}</code>
                  <p className="studio-measurements">
                    {node.element.offsetWidth} × {node.element.offsetHeight} px ·{' '}
                    {node.layout ?? 'flow'} layout
                  </p>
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
                  <h2>Select an element</h2>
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
