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
  createDocument,
  cssSuggestions,
  decodeShare,
  encodeShare,
  parseDocument,
  TOKEN_NAMES,
  validStyleValue,
} from './format';
import { History } from './history';
import { resizeBox, snapValue } from './snapping';
import {
  listExperiments,
  loadDraft,
  saveDraft,
  saveExperiment,
  type SavedExperiment,
} from './persistence';
import type { AddedElement, DesignDocument, EditableMetadata, ElementOverride } from './types';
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
  borderStyle: ['none', 'solid', 'dashed', 'dotted'],
  overflow: ['visible', 'hidden', 'auto', 'scroll'],
};
const label = (key: string) =>
  key.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase());
const numeric = (value: string) => (/^-?\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : value);
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function StudioEditor({
  children,
  storyId,
  globals = {},
  onGlobalsChange,
  enabled: controlled,
  onEnabledChange,
}: StudioEditorProps) {
  const [localEnabled, setLocalEnabled] = useState(false);
  const enabled = controlled ?? localEnabled;
  const [document, setDocument] = useState(() => createDocument(storyId, globals));
  const history = useRef(new History(document));
  const [selected, select] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [registry, setRegistry] = useState(new Map<string, RegisteredElement>());
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('Draft');
  const [savedJSON, setSavedJSON] = useState('');
  const [experiments, setExperiments] = useState<SavedExperiment[]>([]);
  const [message, setMessage] = useState('');
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({});
  const [rects, setRects] = useState<{ selected?: DOMRect; hovered?: DOMRect; frame?: DOMRect }>(
    {},
  );
  const surface = useRef<HTMLDivElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const dragLayer = useRef<string | null>(null);
  const current = useRef(document);
  current.current = document;
  const globalsCallback = useRef(onGlobalsChange);
  globalsCallback.current = onGlobalsChange;
  const setEnabled = (value: boolean) => {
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
  const change = useCallback((update: (doc: DesignDocument) => DesignDocument) => {
    const next = update(current.current);
    history.current.set(next);
    current.current = next;
    setDocument(next);
    setMessage('');
  }, []);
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
  const apply = useCallback((next: DesignDocument) => {
    history.current = new History(next);
    current.current = next;
    setDocument(next);
    select(null);
    globalsCallback.current?.(next.globals);
  }, []);
  useEffect(() => {
    let canceled = false;
    setReady(false);
    select(null);
    const initial = createDocument(storyId, globals);
    history.current = new History(initial);
    current.current = initial;
    setDocument(initial);
    const shared = window.location.hash.startsWith('#design=') ? window.location.hash : '';
    if (shared) {
      try {
        const doc = decodeShare(shared);
        if (doc.storyId === storyId) {
          apply(doc);
          setMessage('Shared experiment opened. Save a named copy to keep it.');
        }
      } catch (error) {
        setMessage(String(error));
      }
    }
    Promise.all([loadDraft(storyId), listExperiments()])
      .then(([draft, all]) => {
        if (canceled) return;
        setExperiments(all);
        if (draft && !shared && JSON.stringify(current.current) === JSON.stringify(initial))
          apply(draft);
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
  useEffect(() => {
    if (!ready) return;
    const incoming = createDocument(storyId, globals).globals;
    if (JSON.stringify(incoming) !== JSON.stringify(current.current.globals)) {
      const next = { ...current.current, globals: incoming };
      current.current = next;
      history.current.current = next;
      setDocument(next);
    }
  }, [
    globals.theme,
    globals.accent,
    globals.locale,
    globals.width,
    globals.height,
    ready,
    storyId,
  ]);
  useEffect(() => {
    if (!ready) return;
    setStatus('Saving draft…');
    const timer = setTimeout(
      () =>
        saveDraft(document)
          .then(() => setStatus('Draft autosaved'))
          .catch(() => setStatus('Storage unavailable')),
      450,
    );
    return () => clearTimeout(timer);
  }, [document, ready]);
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
    updateRects();
    const observer = new ResizeObserver(updateRects);
    if (surface.current) observer.observe(surface.current);
    for (const item of registry.values()) observer.observe(item.element);
    window.addEventListener('resize', updateRects);
    window.addEventListener('scroll', updateRects, true);
    return () => {
      observer.disconnect();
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
    const next = history.current.undo();
    current.current = next;
    setDocument(next);
  };
  const redo = () => {
    const next = history.current.redo();
    current.current = next;
    setDocument(next);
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
      (event.target instanceof HTMLElement &&
        event.target.closest('input,textarea,select,[contenteditable]'))
    )
      return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (event.key.startsWith('Arrow') && selected) {
      event.preventDefault();
      nudge(event.key, event.shiftKey ? 8 : 1);
    } else if (event.key === 'Escape') select(null);
    else if ((event.key === 'Delete' || event.key === 'Backspace') && selected) {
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
    const move = (e: globalThis.PointerEvent) => {
      const delta = { x: e.clientX - start.x, y: e.clientY - start.y };
      if (handle === 'move') {
        const parent = node.parentId ? registry.get(node.parentId) : undefined;
        const free = parent?.layout === 'free';
        patch(selected, {
          style: free
            ? {
                position: 'absolute',
                left: Math.round(((parseFloat(computed.left) || 0) + delta.x / scale) / 8) * 8,
                top: Math.round(((parseFloat(computed.top) || 0) + delta.y / scale) / 8) * 8,
              }
            : {
                marginLeft: Math.round((left + delta.x / scale) / 8) * 8,
                marginTop: Math.round((top + delta.y / scale) / 8) * 8,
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
    const end = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', end);
      target.removeEventListener('pointercancel', end);
      history.current.commit();
      setGuides({});
      setDocument({ ...current.current });
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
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
  const bridgeState = useRef({ enabled, selected, storyId, registry, document });
  bridgeState.current = { enabled, selected, storyId, registry, document };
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
          } else if (action.type === 'undo') bridgeActions.current.undo();
          else if (action.type === 'redo') bridgeActions.current.redo();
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
    () => ({ document, enabled, selected, registry, register, select, change, patch }),
    [document, enabled, selected, registry, register, change, patch],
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
      if (next.storyId !== storyId)
        throw new Error(`This experiment belongs to “${next.storyId}”. Open that story first.`);
      for (const [id, item] of Object.entries(next.overrides)) {
        const instance = registry.get(id);
        if (!instance || !item.component) continue;
        if (item.component !== instance.component)
          throw new Error(`Component descriptor does not match layer “${id}”.`);
        validateComponentProps(item.component, { ...instance.componentProps, ...item.props });
      }
      apply(next);
      setMessage('Experiment imported.');
      setShowImport(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Import failed.');
    }
  };
  const tokens = Object.fromEntries(
    Object.entries(document.tokens).map(([key, value]) => [
      `--exo-${key.replace(/^--exo-/, '')}`,
      value,
    ]),
  ) as CSSProperties;
  const dirty = savedJSON !== JSON.stringify(document);
  return (
    <DesignContext.Provider value={context}>
      <div
        className={`studio-editor ${enabled ? 'is-editing' : 'is-preview'}`}
        onKeyDown={handleKeys}
        tabIndex={-1}
        data-testid="studio-editor"
      >
        <div className="studio-editor-toolbar" role="group" aria-label="Authoring toolbar">
          <div className="studio-mode">
            <button type="button" aria-pressed={!enabled} onClick={() => setEnabled(false)}>
              Preview
            </button>
            <button type="button" aria-pressed={enabled} onClick={() => setEnabled(true)}>
              Edit design
            </button>
          </div>
          <span className="studio-draft-status">{dirty ? status : 'Named experiment saved'}</span>
          <div className="studio-toolbar-actions">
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
            <button
              type="button"
              onClick={() => {
                try {
                  const url = new URL(window.location.href);
                  url.hash = encodeShare(document);
                  historyReplace(url);
                  navigator.clipboard
                    ?.writeText(url.href)
                    .then(() => setMessage('Share link copied.'))
                    .catch(() => setMessage(`Share link: ${url.href}`));
                  if (!navigator.clipboard) setMessage(`Share link: ${url.href}`);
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
                download(
                  `${document.name.replace(/[^a-z0-9-]/gi, '-')}.json`,
                  JSON.stringify(document, null, 2),
                  'application/json',
                );
              }}
            >
              Export JSON
            </button>
            <button type="button" onClick={() => setShowImport(!showImport)}>
              Import
            </button>
          </div>
        </div>
        {message && (
          <div className="studio-notice" role="status">
            {message}
            <button type="button" aria-label="Dismiss notification" onClick={() => setMessage('')}>
              ×
            </button>
          </div>
        )}
        {showImport && (
          <div className="studio-import">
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
              accept=".json,application/json"
              ref={upload}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 500_000) {
                  setMessage('File is too large (500 KB limit).');
                  return;
                }
                importDocument(await file.text());
              }}
            />
            <button type="button" onClick={() => importDocument(importText)}>
              Apply import
            </button>
          </div>
        )}
        <div className="studio-editor-body">
          {enabled && (
            <aside className="studio-layer-panel" aria-label="Layers">
              <div className="studio-panel-heading">
                LAYERS <span>{registry.size}</span>
              </div>
              <p className="studio-panel-hint">Select on canvas. Drag siblings to reorder.</p>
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
                        reorder(dragLayer.current ?? e.dataTransfer.getData('text/plain'), item.id);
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
                  onClick={async () => {
                    try {
                      const all = await saveExperiment(document);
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
                    .filter((item) => item.storyId === storyId)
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
          {enabled && (
            <aside className="studio-property-panel" aria-label="Design inspector">
              <div className="studio-panel-heading">DESIGN INSPECTOR</div>
              {node ? (
                <>
                  <nav className="studio-breadcrumbs" aria-label="Selection hierarchy">
                    {crumbs.map((item) => (
                      <button key={item.id} type="button" onClick={() => select(item.id)}>
                        {item.name}
                      </button>
                    ))}
                  </nav>
                  <h3>{node.name}</h3>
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
                          const id = `${added.parentId}.added-${crypto.randomUUID().slice(0, 8)}`;
                          change((doc) => ({
                            ...doc,
                            added: [...doc.added, { ...added, id }],
                            overrides: { ...doc.overrides, [id]: { ...doc.overrides[added.id] } },
                          }));
                          select(id);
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
                  onClick={() =>
                    download(
                      'exosnap-design-suggestions.css',
                      cssSuggestions(document, [...registry.values()]),
                      'text/css',
                    )
                  }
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
