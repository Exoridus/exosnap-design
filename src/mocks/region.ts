export interface RegionPoint {
  x: number;
  y: number;
}
export interface RegionSize {
  width: number;
  height: number;
}
export interface RegionRect extends RegionPoint, RegionSize {}
export type RegionScenario = 'empty' | 'drawn' | 'locked';
export type RegionDragMode = 'draw' | 'move' | 'nw' | 'ne' | 'sw' | 'se';
export type RegionArrowKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';
export interface RegionState {
  sourcePixelSize: RegionSize;
  selection: RegionRect;
  phase: 'selecting' | 'locked' | 'cancelled';
  drag: { mode: RegionDragMode; start: RegionPoint; origin: RegionRect } | null;
}
export type RegionAction =
  | { type: 'reset'; scenario?: RegionScenario; sourcePixelSize?: RegionSize }
  | { type: 'preset'; aspect: number }
  | { type: 'pointer-start'; mode: RegionDragMode; point: RegionPoint }
  | { type: 'pointer-move'; point: RegionPoint }
  | { type: 'pointer-end' }
  | { type: 'key'; key: RegionArrowKey; ctrl?: boolean; shift?: boolean }
  | { type: 'apply'; logicalSize?: RegionSize }
  | { type: 'cancel' };

export const DEFAULT_REGION_SOURCE = { width: 1280, height: 800 };
export const DRAWN_REGION = { x: 0.15, y: 0.18, width: 0.6, height: 0.6 };
const EMPTY_REGION = { x: 0, y: 0, width: 0, height: 0 };
const clamp = (value: number, minimum: number, maximum: number) =>
  Math.max(minimum, Math.min(maximum, value));
const finitePoint = (point: RegionPoint) => Number.isFinite(point.x) && Number.isFinite(point.y);
const normalizedSize = (size: RegionSize): RegionSize => ({
  width: Number.isFinite(size.width) && size.width > 0 ? size.width : 0,
  height: Number.isFinite(size.height) && size.height > 0 ? size.height : 0,
});
export function regionMinimum(source: RegionSize): RegionSize {
  return {
    width: source.width > 0 ? Math.min(1, 64 / source.width) : 1,
    height: source.height > 0 ? Math.min(1, 64 / source.height) : 1,
  };
}

/** Normalized geometry follows RegionSelectionOverlay.qml; display scaling never enters the model. */
export function selectionFromEdges(
  source: RegionSize,
  left: number,
  top: number,
  right: number,
  bottom: number,
): RegionRect {
  if (![left, top, right, bottom].every(Number.isFinite)) return { ...EMPTY_REGION };
  const min = regionMinimum(source);
  const width = clamp(Math.abs(right - left), min.width, 1);
  const height = clamp(Math.abs(bottom - top), min.height, 1);
  return {
    x: clamp(Math.min(left, right), 0, 1 - width),
    y: clamp(Math.min(top, bottom), 0, 1 - height),
    width,
    height,
  };
}

/** Client bounds already include any CSS scale, so this also handles fit/50%/200% previews. */
export function normalizedPointer(
  point: RegionPoint,
  bounds: { left: number; top: number; width: number; height: number },
): RegionPoint | null {
  if (
    !finitePoint(point) ||
    ![bounds.left, bounds.top, bounds.width, bounds.height].every(Number.isFinite) ||
    bounds.width <= 0 ||
    bounds.height <= 0
  )
    return null;
  return { x: (point.x - bounds.left) / bounds.width, y: (point.y - bounds.top) / bounds.height };
}

export function regionPhysicalRect(selection: RegionRect, source: RegionSize): RegionRect {
  return {
    x: Math.round(selection.x * source.width),
    y: Math.round(selection.y * source.height),
    width: Math.round(selection.width * source.width),
    height: Math.round(selection.height * source.height),
  };
}

/** Aspect is measured in physical pixels, whose x/y denominators can differ. */
export function regionPreset(source: RegionSize, aspect: number): RegionRect {
  if (source.width <= 0 || source.height <= 0 || !Number.isFinite(aspect) || aspect <= 0)
    return { ...EMPTY_REGION };
  const monitorAspect = source.width / source.height;
  let width = 0.7,
    height = (width * monitorAspect) / aspect;
  if (height > 0.7) {
    height = 0.7;
    width = (height * aspect) / monitorAspect;
  }
  return { x: (1 - width) / 2, y: (1 - height) / 2, width, height };
}

export function createRegionState({
  sourcePixelSize = DEFAULT_REGION_SOURCE,
  scenario = 'empty',
}: { sourcePixelSize?: RegionSize; scenario?: RegionScenario } = {}): RegionState {
  return {
    sourcePixelSize: normalizedSize(sourcePixelSize),
    selection: { ...(scenario === 'empty' ? EMPTY_REGION : DRAWN_REGION) },
    phase: scenario === 'locked' ? 'locked' : 'selecting',
    drag: null,
  };
}
export function hasRegionSelection(state: Pick<RegionState, 'selection'>): boolean {
  return state.selection.width > 0 && state.selection.height > 0;
}

/** Native Apply additionally needs an 8px logical target; Return only needs a selected region. */
export function canApplyRegion(state: RegionState, logicalSize?: RegionSize): boolean {
  return (
    state.phase === 'selecting' &&
    hasRegionSelection(state) &&
    state.sourcePixelSize.width > 0 &&
    state.sourcePixelSize.height > 0 &&
    (!logicalSize ||
      (state.selection.width * logicalSize.width >= 8 &&
        state.selection.height * logicalSize.height >= 8))
  );
}

export function regionReducer(state: RegionState, action: RegionAction): RegionState {
  if (action.type === 'reset')
    return createRegionState({
      scenario: action.scenario,
      sourcePixelSize: action.sourcePixelSize ?? state.sourcePixelSize,
    });
  if (state.phase !== 'selecting') return state;
  switch (action.type) {
    case 'preset':
      return {
        ...state,
        selection: regionPreset(state.sourcePixelSize, action.aspect),
        drag: null,
      };
    case 'cancel':
      return { ...state, phase: 'cancelled', drag: null };
    case 'apply':
      return canApplyRegion(state, action.logicalSize)
        ? { ...state, phase: 'locked', drag: null }
        : state;
    case 'pointer-start': {
      if (!finitePoint(action.point) || (action.mode !== 'draw' && !hasRegionSelection(state)))
        return state;
      const point =
        action.mode === 'draw'
          ? { x: clamp(action.point.x, 0, 1), y: clamp(action.point.y, 0, 1) }
          : action.point;
      return {
        ...state,
        drag: { mode: action.mode, start: point, origin: state.selection },
        selection:
          action.mode === 'draw'
            ? selectionFromEdges(state.sourcePixelSize, point.x, point.y, point.x, point.y)
            : state.selection,
      };
    }
    case 'pointer-end':
      return state.drag ? { ...state, drag: null } : state;
    case 'pointer-move': {
      const drag = state.drag;
      if (!drag || !finitePoint(action.point)) return state;
      if (drag.mode === 'draw')
        return {
          ...state,
          selection: selectionFromEdges(
            state.sourcePixelSize,
            drag.start.x,
            drag.start.y,
            clamp(action.point.x, 0, 1),
            clamp(action.point.y, 0, 1),
          ),
        };
      const origin = drag.origin;
      if (drag.mode === 'move')
        return {
          ...state,
          selection: {
            ...origin,
            x: clamp(origin.x + action.point.x - drag.start.x, 0, 1 - origin.width),
            y: clamp(origin.y + action.point.y - drag.start.y, 0, 1 - origin.height),
          },
        };
      const left = drag.mode === 'nw' || drag.mode === 'sw' ? action.point.x : origin.x;
      const right =
        drag.mode === 'ne' || drag.mode === 'se' ? action.point.x : origin.x + origin.width;
      const top = drag.mode === 'nw' || drag.mode === 'ne' ? action.point.y : origin.y;
      const bottom =
        drag.mode === 'sw' || drag.mode === 'se' ? action.point.y : origin.y + origin.height;
      return {
        ...state,
        selection: selectionFromEdges(state.sourcePixelSize, left, top, right, bottom),
      };
    }
    case 'key': {
      if (!hasRegionSelection(state)) return state;
      const step = action.ctrl ? 0.01 : 0.02,
        min = regionMinimum(state.sourcePixelSize);
      let { x, y, width, height } = state.selection;
      if (action.key === 'ArrowLeft') {
        if (action.shift) width = Math.max(min.width, width - step);
        else x = Math.max(0, x - step);
      }
      if (action.key === 'ArrowRight') {
        if (action.shift) width = Math.min(1 - x, width + step);
        else x = Math.min(1 - width, x + step);
      }
      if (action.key === 'ArrowUp') {
        if (action.shift) height = Math.max(min.height, height - step);
        else y = Math.max(0, y - step);
      }
      if (action.key === 'ArrowDown') {
        if (action.shift) height = Math.min(1 - y, height + step);
        else y = Math.min(1 - height, y + step);
      }
      return { ...state, selection: { x, y, width, height }, drag: null };
    }
  }
}
