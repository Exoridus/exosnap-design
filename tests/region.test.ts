import { describe, expect, it } from 'vitest';
import {
  createRegionState,
  regionReducer,
  selectionFromEdges,
  regionPhysicalRect,
  regionPreset,
  normalizedPointer,
  canApplyRegion,
  type RegionRect,
} from '../src/mocks/region';

const source = { width: 1280, height: 800 };
const rect = { x: 0.15, y: 0.18, width: 0.6, height: 0.6 };
const closeRect = (value: RegionRect, expected: RegionRect) => {
  for (const key of ['x', 'y', 'width', 'height'] as const)
    expect(value[key]).toBeCloseTo(expected[key], 10);
};

describe('native region coordinates', () => {
  it('uses physical source pixels for minimum dimensions independently of logical viewport scale', () => {
    const selection = selectionFromEdges({ width: 2560, height: 1440 }, 0.5, 0.5, 0.5, 0.5);
    closeRect(selection, { x: 0.5, y: 0.5, width: 0.025, height: 64 / 1440 });
    expect(regionPhysicalRect(selection, { width: 2560, height: 1440 })).toEqual({
      x: 1280,
      y: 720,
      width: 64,
      height: 64,
    });
    expect(
      normalizedPointer({ x: 420, y: 270 }, { left: 100, top: 70, width: 640, height: 400 }),
    ).toEqual({ x: 0.5, y: 0.5 });
  });
  it('clamps backwards draws, crossed corners and out-of-bounds drags to the monitor', () => {
    closeRect(selectionFromEdges(source, 0.7, 0.8, 0.2, 0.1), {
      x: 0.2,
      y: 0.1,
      width: 0.5,
      height: 0.7,
    });
    closeRect(selectionFromEdges(source, 0.99, 0.99, 0.99, 0.99), {
      x: 0.95,
      y: 0.92,
      width: 0.05,
      height: 0.08,
    });
    closeRect(selectionFromEdges(source, -3, -4, 5, 7), { x: 0, y: 0, width: 1, height: 1 });
  });
  it('derives aspect presets in physical pixels on a nonsquare monitor', () => {
    const square = regionPreset({ width: 1920, height: 1080 }, 1);
    closeRect(square, { x: 0.303125, y: 0.15, width: 0.39375, height: 0.7 });
    expect(regionPhysicalRect(square, { width: 1920, height: 1080 })).toMatchObject({
      width: 756,
      height: 756,
    });
  });
  it('keeps every finite draw inside bounds and rejects nonfinite input without corrupting selection', () => {
    for (const edges of [
      [-0.5, 0.4, 0.2, 1.8],
      [0.8, 0.9, -0.3, -0.2],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
    ]) {
      const selected = selectionFromEdges(source, ...(edges as [number, number, number, number]));
      expect(selected.x).toBeGreaterThanOrEqual(0);
      expect(selected.y).toBeGreaterThanOrEqual(0);
      expect(selected.x + selected.width).toBeLessThanOrEqual(1);
      expect(selected.y + selected.height).toBeLessThanOrEqual(1);
      expect(regionPhysicalRect(selected, source).width).toBeGreaterThanOrEqual(64);
      expect(regionPhysicalRect(selected, source).height).toBeGreaterThanOrEqual(64);
    }
    const state = createRegionState({ sourcePixelSize: source, scenario: 'drawn' });
    expect(
      regionReducer(state, { type: 'pointer-start', mode: 'draw', point: { x: NaN, y: 0.3 } }),
    ).toBe(state);
    expect(normalizedPointer({ x: 5, y: 5 }, { left: 0, top: 0, width: 0, height: 0 })).toBeNull();
  });
});

describe('native region gesture and capture ownership', () => {
  it('draws from an empty state and moves the full rectangle without changing its dimensions', () => {
    let state = createRegionState({ sourcePixelSize: source });
    expect(canApplyRegion(state)).toBe(false);
    state = regionReducer(state, {
      type: 'pointer-start',
      mode: 'draw',
      point: { x: 0.2, y: 0.2 },
    });
    state = regionReducer(state, { type: 'pointer-move', point: { x: 0.7, y: 0.7 } });
    state = regionReducer(state, { type: 'pointer-end' });
    closeRect(state.selection, { x: 0.2, y: 0.2, width: 0.5, height: 0.5 });
    state = regionReducer(state, {
      type: 'pointer-start',
      mode: 'move',
      point: { x: 0.4, y: 0.4 },
    });
    state = regionReducer(state, { type: 'pointer-move', point: { x: 1.2, y: -1 } });
    closeRect(state.selection, { x: 0.5, y: 0, width: 0.5, height: 0.5 });
  });
  it.each([
    ['nw', { x: 0.1, y: 0.1 }, { x: 0.1, y: 0.1, width: 0.65, height: 0.68 }],
    ['ne', { x: 0.9, y: 0.1 }, { x: 0.15, y: 0.1, width: 0.75, height: 0.68 }],
    ['sw', { x: 0.1, y: 0.9 }, { x: 0.1, y: 0.18, width: 0.65, height: 0.72 }],
    ['se', { x: 0.9, y: 0.9 }, { x: 0.15, y: 0.18, width: 0.75, height: 0.72 }],
  ] as const)('resizes the %s corner while retaining its opposite anchor', (mode, point, want) => {
    let state = createRegionState({ sourcePixelSize: source, scenario: 'drawn' });
    state = regionReducer(state, { type: 'pointer-start', mode, point: { x: rect.x, y: rect.y } });
    state = regionReducer(state, { type: 'pointer-move', point });
    closeRect(state.selection, want);
  });
  it('moves by two percent, uses Ctrl for one percent, and Shift for anchored resize', () => {
    let state = createRegionState({ sourcePixelSize: source, scenario: 'drawn' });
    state = regionReducer(state, { type: 'key', key: 'ArrowRight' });
    state = regionReducer(state, { type: 'key', key: 'ArrowDown', ctrl: true });
    closeRect(state.selection, { x: 0.17, y: 0.19, width: 0.6, height: 0.6 });
    state = regionReducer(state, { type: 'key', key: 'ArrowLeft', shift: true });
    state = regionReducer(state, { type: 'key', key: 'ArrowUp', shift: true, ctrl: true });
    closeRect(state.selection, { x: 0.17, y: 0.19, width: 0.58, height: 0.59 });
    for (let i = 0; i < 100; i++)
      state = regionReducer(state, { type: 'key', key: 'ArrowLeft', shift: true });
    expect(regionPhysicalRect(state.selection, source).width).toBe(64);
  });
  it('retains the native eight-logical-pixel Apply gate while Enter accepts a valid physical region', () => {
    let state = createRegionState({ sourcePixelSize: { width: 8192, height: 8192 } });
    state = regionReducer(state, {
      type: 'pointer-start',
      mode: 'draw',
      point: { x: 0.5, y: 0.5 },
    });
    state = regionReducer(state, { type: 'pointer-end' });
    expect(canApplyRegion(state, { width: 640, height: 400 })).toBe(false);
    expect(canApplyRegion(state)).toBe(true);
  });
  it('locks pointer, keyboard and cancel after applying, and Escape cancels only an editable selection', () => {
    let state = createRegionState({ sourcePixelSize: source, scenario: 'drawn' });
    state = regionReducer(state, { type: 'apply' });
    expect(state.phase).toBe('locked');
    for (const action of [
      { type: 'key', key: 'ArrowLeft' },
      { type: 'cancel' },
      { type: 'pointer-start', mode: 'draw', point: { x: 0.1, y: 0.1 } },
    ] as const)
      expect(regionReducer(state, action)).toBe(state);
    closeRect(state.selection, rect);
    const cancelled = regionReducer(createRegionState({ sourcePixelSize: source }), {
      type: 'cancel',
    });
    expect(cancelled.phase).toBe('cancelled');
    expect(canApplyRegion(cancelled)).toBe(false);
  });
});
