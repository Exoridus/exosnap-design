import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Button } from '../components';
import { Editable } from '../inspector/Editable';
import { useDesign } from '../inspector/context';
import { useText } from '../locales';
import { useEnvironment } from '../workflows/environment';
import {
  canApplyRegion,
  createRegionState,
  DEFAULT_REGION_SOURCE,
  hasRegionSelection,
  normalizedPointer,
  regionPhysicalRect,
  regionReducer,
  type RegionArrowKey,
  type RegionDragMode,
  type RegionRect,
  type RegionScenario,
  type RegionSize,
} from '../mocks/region';
import './region.css';

const OVERLAY_SOURCE = 'app/quick/ExoSnap/Quick/RegionSelectionOverlay.qml';
const corners = [
  { key: 'nw', de: 'oben links', en: 'top left', right: false, bottom: false },
  { key: 'ne', de: 'oben rechts', en: 'top right', right: true, bottom: false },
  { key: 'sw', de: 'unten links', en: 'bottom left', right: false, bottom: true },
  { key: 'se', de: 'unten rechts', en: 'bottom right', right: true, bottom: true },
] as const;

export interface RegionSelectionProps {
  scenario?: RegionScenario;
  /** Physical monitor pixels, independent from the logical desktop viewport and its display scale. */
  sourcePixelSize?: RegionSize;
  initialAspect?: number;
  onApply?: (selection: RegionRect) => void;
  onCancel?: () => void;
}

export function RegionSelection({
  scenario = 'empty',
  sourcePixelSize = DEFAULT_REGION_SOURCE,
  initialAspect,
  onApply,
  onCancel,
}: RegionSelectionProps) {
  const text = useText();
  const { setReference } = useEnvironment();
  const authoring = useDesign()?.enabled ?? false;
  const [state, dispatch] = useReducer(
    regionReducer,
    { scenario, sourcePixelSize },
    createRegionState,
  );
  const canvas = useRef<HTMLDivElement>(null);
  const dimensions = useRef<HTMLSpanElement>(null);
  const pointer = useRef<number | null>(null);
  const [logicalSize, setLogicalSize] = useState<RegionSize>({
    width: sourcePixelSize.width || 1280,
    height: sourcePixelSize.height || 800,
  });
  const [labelSize, setLabelSize] = useState<RegionSize>({ width: 110, height: 26 });
  const hintId = useId();
  const selected = hasRegionSelection(state);
  const locked = state.phase === 'locked';
  const physical = regionPhysicalRect(state.selection, state.sourcePixelSize);
  const selection = state.selection;
  useEffect(() => {
    pointer.current = null;
    dispatch({
      type: 'reset',
      scenario,
      sourcePixelSize: { width: sourcePixelSize.width, height: sourcePixelSize.height },
    });
    if (initialAspect !== undefined && initialAspect > 0 && Number.isFinite(initialAspect))
      dispatch({ type: 'preset', aspect: initialAspect });
  }, [scenario, sourcePixelSize.width, sourcePixelSize.height, initialAspect]);
  useEffect(() => {
    if (state.phase !== 'cancelled') canvas.current?.focus({ preventScroll: true });
  }, [state.phase, scenario]);
  useEffect(() => {
    setReference(
      'region',
      state.phase === 'cancelled'
        ? 'region-selection-cancelled'
        : locked
          ? 'region-selection-locked'
          : selected
            ? 'region-selection-drawn'
            : 'region-selection-empty',
    );
  }, [setReference, state.phase, locked, selected]);
  useLayoutEffect(() => {
    const measure = () => {
      if (canvas.current?.clientWidth && canvas.current.clientHeight) {
        const width = canvas.current.clientWidth,
          height = canvas.current.clientHeight;
        setLogicalSize((old) =>
          old.width === width && old.height === height ? old : { width, height },
        );
      }
      if (dimensions.current?.offsetWidth && dimensions.current.offsetHeight) {
        const width = dimensions.current.offsetWidth,
          height = dimensions.current.offsetHeight;
        setLabelSize((old) =>
          old.width === width && old.height === height ? old : { width, height },
        );
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (canvas.current) observer.observe(canvas.current);
    if (dimensions.current) observer.observe(dimensions.current);
    return () => observer.disconnect();
  }, [selected, state.phase]);

  const point = (event: PointerEvent) =>
    canvas.current
      ? normalizedPointer(
          { x: event.clientX, y: event.clientY },
          canvas.current.getBoundingClientRect(),
        )
      : null;
  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || state.phase !== 'selecting' || authoring) return;
    const target = event.target as Element;
    if (target.closest('[data-region-action]')) return;
    const position = point(event);
    if (!position) return;
    const handle = target.closest<HTMLElement>('[data-region-handle]')?.dataset.regionHandle;
    const mode: RegionDragMode = handle
      ? (handle as RegionDragMode)
      : target.closest('[data-region-part="selection"]')
        ? 'move'
        : 'draw';
    event.preventDefault();
    canvas.current?.focus({ preventScroll: true });
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    dispatch({ type: 'pointer-start', mode, point: position });
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId) return;
    const position = point(event);
    if (position) dispatch({ type: 'pointer-move', point: position });
  };
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId) return;
    move(event);
    pointer.current = null;
    dispatch({ type: 'pointer-end' });
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const accept = (keyboard = false) => {
    if (!canApplyRegion(state, keyboard ? undefined : logicalSize)) return;
    dispatch({ type: 'apply', logicalSize: keyboard ? undefined : logicalSize });
    pointer.current = null;
    onApply?.({ ...selection });
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (state.phase !== 'selecting' || authoring) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dispatch({ type: 'cancel' });
      pointer.current = null;
      onCancel?.();
    } else if (event.key === 'Enter' && canApplyRegion(state)) {
      event.preventDefault();
      event.stopPropagation();
      accept(true);
    } else if (
      selected &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
    ) {
      event.preventDefault();
      event.stopPropagation();
      dispatch({
        type: 'key',
        key: event.key as RegionArrowKey,
        ctrl: event.ctrlKey,
        shift: event.shiftKey,
      });
    }
  };
  const percent = (value: number) => `${value * 100}%`;
  const geometry: CSSProperties = {
    left: percent(selection.x),
    top: percent(selection.y),
    width: percent(selection.width),
    height: percent(selection.height),
  };
  const labelLeft = Math.max(
    4,
    Math.min(logicalSize.width - labelSize.width - 4, selection.x * logicalSize.width),
  );
  const above = selection.y * logicalSize.height - labelSize.height - 6;
  const labelTop = above < 4 ? selection.y * logicalSize.height + 6 : above;
  return (
    <Editable
      id="region.window"
      name="RegionSelectionWindow"
      source="app/quick/ExoSnap/Quick/RegionSelectionWindow.qml"
      className="region-window"
      layout="free"
    >
      <div
        className="region-synthetic-desktop"
        role="img"
        aria-label={text('Synthetische Bildschirmvorschau', 'Synthetic monitor preview')}
      >
        <div className="region-synthetic-window">
          <div className="region-synthetic-titlebar">
            <i />
            <i />
            <i />
          </div>
          <div className="region-synthetic-content">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
      <p className="region-sr-only" role="status">
        {state.phase === 'cancelled'
          ? text('Bereichsauswahl abgebrochen', 'Region selection cancelled')
          : locked
            ? text('Aufnahmebereich gesperrt', 'Capture region locked')
            : ''}
      </p>
      {state.phase !== 'cancelled' && (
        <Editable
          id="region.root"
          name="RegionSelectionOverlay"
          source={OVERLAY_SOURCE}
          className="region-overlay"
          layout="free"
        >
          <div
            ref={canvas}
            className="region-selector"
            role="group"
            aria-label={text('Aufnahmebereich auswählen', 'Capture region selector')}
            aria-describedby={hintId}
            aria-disabled={locked}
            tabIndex={0}
            data-phase={state.phase}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={() => {
              pointer.current = null;
              dispatch({ type: 'pointer-end' });
            }}
            onKeyDown={key}
          >
            <span id={hintId} className="region-sr-only">
              {text(
                'Mit der Maus ziehen. Pfeiltasten verschieben um 2 %, Strg um 1 %. Umschalt und Pfeiltasten ändern die Größe. Eingabe bestätigt, Escape bricht ab.',
                'Drag with the mouse. Arrow keys move by 2%, or 1% with Ctrl. Shift and arrows resize. Enter applies; Escape cancels.',
              )}
            </span>
            <div
              className="region-shade"
              style={{
                left: 0,
                top: 0,
                width: '100%',
                height: selected ? percent(selection.y) : '100%',
              }}
            />
            {selected && (
              <>
                <div
                  className="region-shade"
                  style={{
                    left: 0,
                    top: percent(selection.y),
                    width: percent(selection.x),
                    height: percent(selection.height),
                  }}
                />
                <div
                  className="region-shade"
                  style={{
                    left: percent(selection.x + selection.width),
                    top: percent(selection.y),
                    right: 0,
                    height: percent(selection.height),
                  }}
                />
                <div
                  className="region-shade"
                  style={{
                    left: 0,
                    top: percent(selection.y + selection.height),
                    width: '100%',
                    bottom: 0,
                  }}
                />
                <Editable
                  id="region.selection"
                  name="CaptureRegion"
                  source={OVERLAY_SOURCE}
                  className="region-selection-shell"
                  style={geometry}
                >
                  <div className="region-selection-border" data-region-part="selection" />
                </Editable>
                {!locked &&
                  corners.map((corner) => (
                    <Editable
                      key={corner.key}
                      id={`region.handle-${corner.key}`}
                      name={`ResizeHandle ${corner.en}`}
                      source={OVERLAY_SOURCE}
                      className="region-handle-position"
                      style={{
                        left: percent(selection.x + (corner.right ? selection.width : 0)),
                        top: percent(selection.y + (corner.bottom ? selection.height : 0)),
                      }}
                    >
                      <button
                        type="button"
                        className="region-resize-handle"
                        data-region-handle={corner.key}
                        aria-label={text(
                          `Aufnahmebereich ${corner.de} ändern`,
                          `Resize capture region ${corner.en}`,
                        )}
                      >
                        <span />
                      </button>
                    </Editable>
                  ))}
                {!locked && state.sourcePixelSize.width > 0 && (
                  <Editable
                    id="region.dimensions"
                    name="RegionDimensions"
                    source={OVERLAY_SOURCE}
                    className="region-dimensions-position"
                    style={{ left: labelLeft, top: labelTop }}
                  >
                    <span ref={dimensions} className="region-dimensions">
                      {physical.width} × {physical.height} px
                    </span>
                  </Editable>
                )}
              </>
            )}
            {!selected && !locked && (
              <Editable
                id="region.instruction"
                name="RegionInstruction"
                source={OVERLAY_SOURCE}
                className="region-instruction-position"
              >
                <span className="region-instruction">
                  {text(
                    'Ziehen wählt aus · Pfeiltasten verschieben · Umschalt + Pfeiltasten ändern die Größe',
                    'Drag to select · Arrow keys move · Shift + arrows resize',
                  )}
                </span>
              </Editable>
            )}
            <Editable
              id="region.apply"
              name="UseSelectedRegion"
              source={OVERLAY_SOURCE}
              component="Button"
              className="region-apply-position"
              editableText
            >
              <Button
                data-region-action="apply"
                disabled={!canApplyRegion(state, logicalSize)}
                onClick={() => accept()}
              >
                {text('Ausgewählten Bereich verwenden', 'Use selected region')}
              </Button>
            </Editable>
          </div>
        </Editable>
      )}
    </Editable>
  );
}
