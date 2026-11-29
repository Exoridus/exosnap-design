import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Editor } from '../src/windows/Editor';
import { ThemeProvider } from '../src/tokens/theme';
import {
  createEditorState,
  editorReducer,
  timelineEnd,
  timelineTimeAt,
  type EditorState,
} from '../src/mocks/editor';

function selected(): EditorState {
  const state = createEditorState();
  return editorReducer(state, { type: 'SELECT', id: 'video-1' });
}

describe('editor timeline transactions', () => {
  it('applies the multi-selection gain to audio targets without changing video transforms', () => {
    let state = selected();
    state = editorReducer(state, { type: 'SELECT', id: 'video-3', additive: true });
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'audio-1',
      field: 'gain',
      value: -6,
    });
    expect(
      state.document.clips
        .filter((c) => c.id === 'audio-1' || c.id === 'audio-3')
        .map((c) => c.gain),
    ).toEqual([-6, -6]);
    expect(state.document.clips.find((c) => c.id === 'video-1')?.gain).toBe(0);
    expect(state.past).toHaveLength(1);
  });
  it('keeps a paused playhead inside the new timeline after deleting its ending clips', () => {
    let state = editorReducer(createEditorState(), { type: 'SELECT', id: 'video-3' });
    state = editorReducer(state, { type: 'SEEK', time: 150 });
    state = editorReducer(state, { type: 'DELETE' });
    expect(state.playhead).toBeCloseTo(95.2, 8);
  });
  it('seeks at the same logical time when the workbench preview is scaled and scrolled', () => {
    expect(
      timelineTimeAt(234, { left: 100, width: 545, logicalWidth: 1090, scrollLeft: 0 }, 10),
    ).toBe(10);
    expect(
      timelineTimeAt(234, { left: 100, width: 545, logicalWidth: 1090, scrollLeft: 200 }, 10),
    ).toBe(30);
  });
  it('rejects a nonfinite move instead of corrupting timeline coordinates', () => {
    const state = selected();
    expect(
      editorReducer(state, { type: 'MOVE', id: 'video-1', start: Number.NaN }).document,
    ).toEqual(state.document);
  });

  it('requires a selected clip for a selected-range export', () => {
    let state = createEditorState();
    state = editorReducer(state, { type: 'EXPORT_OPTION', key: 'range', value: 'selected' });
    expect(editorReducer(state, { type: 'EXPORT_START' }).exportJob.status).toBe('idle');
  });
  it('splits linked audio/video at the playhead and preserves source continuity', () => {
    let state = selected();
    state = editorReducer(state, { type: 'SEEK', time: 15 });
    state = editorReducer(state, { type: 'SPLIT' });
    const video = state.document.clips
      .filter((c) => c.trackId === 'track-video' && c.start < 38)
      .sort((a, b) => a.start - b.start);
    expect(video.map((c) => [c.start, c.duration, c.sourceIn])).toEqual([
      [0, 15, 0],
      [15, 23, 15],
    ]);
    expect(
      state.document.clips
        .filter((c) => c.trackId === 'track-audio' && c.start < 38)
        .map((c) => c.duration),
    ).toEqual([15, 23]);
    expect(state.past).toHaveLength(1);
  });

  it('does not create zero-length clips when splitting on a clip boundary', () => {
    const state = selected();
    const result = editorReducer(editorReducer(state, { type: 'SEEK', time: 0 }), {
      type: 'SPLIT',
    });
    expect(result.document.clips).toHaveLength(6);
    expect(result.past).toHaveLength(0);
  });

  it('clamps left trims to the available source and retains at least one frame', () => {
    let state = selected();
    state = editorReducer(state, { type: 'TRIM', id: 'video-1', edge: 'start', time: -30 });
    expect(state.document.clips.find((c) => c.id === 'video-1')?.start).toBe(0);
    state = editorReducer(state, { type: 'TRIM', id: 'video-1', edge: 'start', time: 1000 });
    const clip = state.document.clips.find((c) => c.id === 'video-1')!;
    expect(clip.duration).toBeCloseTo(1 / 30, 8);
    expect(clip.sourceIn + clip.duration).toBeCloseTo(38, 8);
  });

  it('moves linked clips without changing their media offsets and prevents negative time', () => {
    let state = selected();
    state = editorReducer(state, { type: 'MOVE', id: 'video-1', start: -8 });
    expect(state.document.clips.find((c) => c.id === 'video-1')?.start).toBe(0);
    state = editorReducer(state, { type: 'MOVE', id: 'video-1', start: 8 });
    expect(
      state.document.clips
        .filter((c) => c.linkedGroup === 'pair-1')
        .map((c) => [c.start, c.sourceIn]),
    ).toEqual([
      [8, 0],
      [8, 0],
    ]);
    expect(state.past).toHaveLength(1);
  });

  it('undoes a committed drag in one action and invalidates redo after another edit', () => {
    let state = selected();
    state = editorReducer(state, { type: 'MOVE', id: 'video-1', start: 5 });
    state = editorReducer(state, { type: 'UNDO' });
    expect(state.document.clips.find((c) => c.id === 'video-1')?.start).toBe(0);
    state = editorReducer(state, { type: 'REDO' });
    expect(state.document.clips.find((c) => c.id === 'video-1')?.start).toBe(5);
    state = editorReducer(state, { type: 'UNDO' });
    state = editorReducer(state, { type: 'DELETE' });
    expect(state.document.clips).toHaveLength(4);
    expect(state.future).toHaveLength(0);
  });

  it('protects clips on locked tracks from editing', () => {
    let state = selected();
    state = editorReducer(state, { type: 'TRACK_TOGGLE', id: 'track-video', field: 'locked' });
    const before = state.document.clips;
    state = editorReducer(state, { type: 'DELETE' });
    expect(state.document.clips).toEqual(before);
  });

  it('stops at the timeline end and loops only when requested', () => {
    let state = createEditorState();
    state = editorReducer(state, { type: 'SEEK', time: timelineEnd(state.document) - 0.1 });
    state = editorReducer(state, { type: 'PLAY' });
    state = editorReducer(state, { type: 'TICK', delta: 1 });
    expect(state.playing).toBe(false);
    expect(state.playhead).toBe(timelineEnd(state.document));
    state = editorReducer(state, { type: 'OPTION', key: 'loop', value: true });
    state = editorReducer(state, { type: 'PLAY' });
    state = editorReducer(state, { type: 'TICK', delta: 1 });
    expect(state.playing).toBe(true);
    expect(state.playhead).toBeLessThan(2);
  });

  it('keeps cancelling export final even if a stale progress event arrives', () => {
    let state = editorReducer(createEditorState(), { type: 'EXPORT_START' });
    state = editorReducer(state, { type: 'EXPORT_TICK', delta: 20 });
    expect(state.exportJob.progress).toBe(20);
    state = editorReducer(state, { type: 'EXPORT_CANCEL' });
    state = editorReducer(state, { type: 'EXPORT_TICK', delta: 80 });
    expect(state.exportJob.status).toBe('cancelled');
    expect(state.exportJob.progress).toBe(20);
  });

  it('keeps empty and missing-media presets safe for playback and export', () => {
    const empty = createEditorState('edit-empty');
    expect(editorReducer(empty, { type: 'PLAY' }).playing).toBe(false);
    expect(editorReducer(empty, { type: 'EXPORT_START' }).exportJob.status).toBe('idle');
    const missing = createEditorState('edit-missing-media');
    expect(editorReducer(missing, { type: 'EXPORT_START' }).exportJob.status).toBe('idle');
  });
});

describe('editor controls', () => {
  beforeAll(() =>
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    ),
  );
  afterAll(() => vi.unstubAllGlobals());

  function mount(scenario = 'edit-default') {
    return render(
      createElement(ThemeProvider, { locale: 'en', children: createElement(Editor, { scenario }) }),
    );
  }

  it('shows only compatible multi-selection controls and restores transforms for one video clip', () => {
    mount('edit-selected-clip');
    expect(screen.queryByRole('spinbutton', { name: 'Scale' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Linked selection' }));
    fireEvent.click(screen.getByRole('button', { name: /Summit Loop.mkv, V1/ }));
    expect(screen.getByRole('spinbutton', { name: 'Scale' })).toHaveValue(100);
  });

  it('connects time entry, linked split and undo to the timeline', () => {
    const { container } = mount();
    fireEvent.click(screen.getAllByRole('button', { name: /Ridge Run.mkv, V1/ })[0]);
    const position = screen.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' });
    fireEvent.change(position, { target: { value: '00:15.000' } });
    fireEvent.blur(position);
    fireEvent.click(screen.getByRole('button', { name: 'Split (S)' }));
    expect(container.querySelectorAll('.editor-clip')).toHaveLength(8);
    fireEvent.click(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' }));
    expect(container.querySelectorAll('.editor-clip')).toHaveLength(6);
  });

  it('advances the ruler by one frame without applying the global shortcut twice', () => {
    mount();
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Playhead' }), { key: 'ArrowRight' });
    expect(screen.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' })).toHaveValue('00:42.533');
  });

  it('opens export, starts progress, and cancels through visible controls', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Export' }).at(-1)!);
    expect(screen.getByRole('progressbar', { name: 'Export progress' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Export cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
