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
  junctionGains,
  sourceReplacementReview,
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

describe('editor junction transactions', () => {
  function crossfade() {
    return editorReducer(editorReducer(createEditorState(), { type: 'SELECT', id: 'video-2' }), {
      type: 'JUNCTION_CREATE',
      outgoing: 'video-2',
      duration: 0.8,
    });
  }

  it('creates linked overlap windows in one transaction and restores the original cut on undo', () => {
    const original = createEditorState();
    const state = crossfade();
    expect(state.document.junctions).toHaveLength(2);
    for (const junction of state.document.junctions) {
      expect(junction.start).toBeCloseTo(95.2);
      expect(junction.end).toBeCloseTo(96);
      const outgoing = state.document.clips.find((c) => c.id === junction.outgoing)!;
      const incoming = state.document.clips.find((c) => c.id === junction.incoming)!;
      expect(outgoing.start + outgoing.duration).toBeCloseTo(junction.end);
      expect(incoming.start).toBeCloseTo(junction.start);
    }
    expect(state.past).toHaveLength(1);
    const undone = editorReducer(state, { type: 'UNDO' });
    expect(undone.document).toEqual(original.document);
    expect(editorReducer(undone, { type: 'REDO' }).document).toEqual(state.document);
  });

  it('edits linked timing with source bounds and a minimum frame overlap', () => {
    let state = crossfade();
    const id = state.document.junctions[0].id;
    state = editorReducer(state, { type: 'JUNCTION_TIME', id, field: 'start', value: 95.4 });
    expect(state.document.clips.find((c) => c.id === 'video-3')?.sourceIn).toBeCloseTo(0.2);
    expect(state.document.clips.find((c) => c.id === 'audio-3')?.sourceIn).toBeCloseTo(0.2);
    state = editorReducer(state, { type: 'JUNCTION_TIME', id, field: 'duration', value: -20 });
    expect(state.document.junctions[0].end - state.document.junctions[0].start).toBeCloseTo(1 / 30);
    state = editorReducer(state, { type: 'JUNCTION_TIME', id, field: 'duration', value: 1000 });
    for (const clip of state.document.clips) {
      expect(clip.sourceIn).toBeGreaterThanOrEqual(0);
      expect(clip.sourceIn + clip.duration).toBeLessThanOrEqual(clip.sourceDuration + 1e-8);
    }
    expect(state.document.junctions[0].end).toBeLessThan(159.2);
  });

  it('does not add an undo step when a junction field is committed without a change', () => {
    const state = crossfade();
    expect(
      editorReducer(state, {
        type: 'JUNCTION_TIME',
        id: state.document.junctions[0].id,
        field: 'duration',
        value: 0.8,
      }),
    ).toBe(state);
  });

  it('preserves the overlap when converting to a hard cut, then removes it without a gap', () => {
    let state = crossfade();
    const junction = state.document.junctions[0];
    const clips = state.document.clips;
    state = editorReducer(state, { type: 'JUNCTION_CONVERT', id: junction.id });
    expect(state.document.junctions.every((j) => j.kind === 'hard-cut')).toBe(true);
    expect(state.document.clips).toEqual(clips);
    state = editorReducer(state, { type: 'JUNCTION_REMOVE_OVERLAP', id: junction.id });
    expect(state.document.junctions).toHaveLength(0);
    const outgoing = state.document.clips.find((c) => c.id === 'video-2')!;
    const incoming = state.document.clips.find((c) => c.id === 'video-3')!;
    expect(outgoing.start + outgoing.duration).toBeCloseTo(incoming.start);
    expect(incoming.sourceIn).toBeCloseTo(incoming.start - 95.2);
    expect(timelineEnd(state.document)).toBeCloseTo(159.2);
    expect(editorReducer(state, { type: 'UNDO' }).document.junctions).toHaveLength(2);
  });

  it('does not create transitions without an adjacent clip or available source handles', () => {
    const original = createEditorState();
    expect(editorReducer(original, { type: 'JUNCTION_CREATE', outgoing: 'video-3' })).toBe(
      original,
    );
    const exhausted = {
      ...original,
      document: {
        ...original.document,
        clips: original.document.clips.map((c) =>
          c.id === 'video-2' ? { ...c, sourceDuration: c.sourceIn + c.duration } : c,
        ),
      },
    };
    expect(editorReducer(exhausted, { type: 'JUNCTION_CREATE', outgoing: 'video-2' })).toBe(
      exhausted,
    );
  });

  it('protects linked transition edits on locked tracks and ignores nonfinite edits', () => {
    const initial = crossfade();
    const id = initial.document.junctions[0].id;
    expect(editorReducer(initial, { type: 'JUNCTION_TIME', id, field: 'end', value: NaN })).toBe(
      initial,
    );
    const locked = editorReducer(initial, {
      type: 'TRACK_TOGGLE',
      id: 'track-audio',
      field: 'locked',
    });
    expect(editorReducer(locked, { type: 'JUNCTION_TIME', id, field: 'duration', value: 2 })).toBe(
      locked,
    );
  });

  it('drops orphaned junctions when a participating clip is deleted and restores them on undo', () => {
    let state = crossfade();
    state = editorReducer(state, { type: 'SELECT', id: 'video-2' });
    state = editorReducer(state, { type: 'DELETE' });
    expect(state.document.junctions).toHaveLength(0);
    expect(editorReducer(state, { type: 'UNDO' }).document.junctions).toHaveLength(2);
  });

  it('draws bounded curve envelopes and applies equal-power audio weights', () => {
    let state = crossfade();
    const audio = state.document.junctions.find((j) => j.trackId === 'track-audio')!;
    state = editorReducer(state, { type: 'JUNCTION_CURVE', id: audio.id, curve: 'bias', bias: 4 });
    state = editorReducer(state, {
      type: 'JUNCTION_AUDIO_LAW',
      id: audio.id,
      value: 'equal-power',
    });
    const updated = state.document.junctions.find((j) => j.id === audio.id)!;
    expect(updated.bias).toBe(1);
    const gains = junctionGains(updated, (updated.start + updated.end) / 2, true);
    expect(gains.incoming).toBeGreaterThan(gains.outgoing);
    expect(gains.incoming ** 2 + gains.outgoing ** 2).toBeCloseTo(1);
    expect(junctionGains(updated, updated.start, true)).toEqual({ incoming: 0, outgoing: 1 });
    expect(junctionGains(updated, updated.end, true).incoming).toBe(1);
  });

  it('seeds only the two explicit native transition presets and keeps their initial history empty', () => {
    const popup = createEditorState('edit-crossfade-popup');
    expect(popup.document.junctions).toHaveLength(2);
    expect(popup.junctionPopup).toBe(popup.selectedJunction);
    expect(popup.past).toHaveLength(0);
    const inspector = createEditorState('edit-transition-selected');
    expect(inspector.rightPanel).toBe('details');
    expect(inspector.selectedJunction).toBeTruthy();
    expect(inspector.junctionPopup).toBeNull();
  });
});

describe('editor source replacement transactions', () => {
  it('uses stable source identity and appends the native missing Practice fixture', () => {
    const baseline = createEditorState();
    expect(baseline.document.clips.filter((c) => c.sourceId === 'source-ridge')).toHaveLength(4);
    const missing = createEditorState('edit-missing-media');
    expect(missing.document.clips).toHaveLength(8);
    expect(missing.document.clips.filter((c) => c.missing).map((c) => c.sourceId)).toEqual([
      'source-practice',
      'source-practice',
    ]);
    expect(timelineEnd(missing.document)).toBeCloseTo(189.2);
    expect(missing.past).toHaveLength(0);
  });

  it('opens and cancels replacement review without changing the document or history', () => {
    const original = createEditorState('edit-missing-media');
    let state = editorReducer(original, { type: 'RELINK', sourceId: 'source-practice' });
    expect(state.sourceReplacement?.sourceId).toBe('source-practice');
    expect(state.document).toBe(original.document);
    state = editorReducer(state, { type: 'REPLACEMENT_CHOOSE', candidate: 'changed' });
    state = editorReducer(state, { type: 'REPLACEMENT_ADOPT', value: true });
    state = editorReducer(state, { type: 'REPLACEMENT_CANCEL' });
    expect(state.sourceReplacement).toBeNull();
    expect(state.document).toBe(original.document);
    expect(state.past).toHaveLength(0);
  });

  it('blocks changed identity until explicit adoption and rejects a short source even after adoption', () => {
    let state = createEditorState('edit-source-relink-review');
    expect(sourceReplacementReview(state)?.reasons).toContain('identity');
    expect(editorReducer(state, { type: 'REPLACEMENT_APPLY' })).toBe(state);
    state = editorReducer(state, { type: 'REPLACEMENT_ADOPT', value: true });
    expect(sourceReplacementReview(state)?.canApply).toBe(true);
    state = editorReducer(state, { type: 'REPLACEMENT_CHOOSE', candidate: 'short' });
    state = editorReducer(state, { type: 'REPLACEMENT_ADOPT', value: true });
    expect(sourceReplacementReview(state)?.reasons).toContain('duration');
    expect(editorReducer(state, { type: 'REPLACEMENT_APPLY' })).toBe(state);
  });

  it('applies one source replacement while preserving clip edits and supports one-step undo/redo', () => {
    let state = editorReducer(selected(), { type: 'MOVE', id: 'video-1', start: 5 });
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'video-1',
      field: 'opacity',
      value: 60,
    });
    const before = state;
    state = editorReducer(state, { type: 'RELINK', sourceId: 'source-ridge' });
    state = editorReducer(state, { type: 'REPLACEMENT_CHOOSE', candidate: 'changed' });
    state = editorReducer(state, { type: 'REPLACEMENT_ADOPT', value: true });
    const affected = sourceReplacementReview(state)!.affectedClips;
    expect(affected).toHaveLength(4);
    state = editorReducer(state, { type: 'REPLACEMENT_APPLY' });
    expect(state.document.clips).toEqual(before.document.clips);
    expect(state.document.sources.find((s) => s.id === 'source-ridge')?.fingerprint).not.toBe(
      before.document.sources.find((s) => s.id === 'source-ridge')?.fingerprint,
    );
    expect(state.document.sources.find((s) => s.id === 'source-summit')).toEqual(
      before.document.sources.find((s) => s.id === 'source-summit'),
    );
    expect(state.past).toHaveLength(before.past.length + 1);
    expect(state.sourceReplacement).toBeNull();
    const restored = editorReducer(state, { type: 'UNDO' });
    expect(restored.document).toEqual(before.document);
    expect(editorReducer(restored, { type: 'REDO' }).document).toEqual(state.document);
  });

  it('recovers all clips from the chosen missing source without changing unrelated sources', () => {
    const before = createEditorState('edit-missing-media');
    let state = editorReducer(before, { type: 'RELINK', sourceId: 'source-practice' });
    expect(sourceReplacementReview(state)?.canApply).toBe(true);
    state = editorReducer(state, { type: 'REPLACEMENT_APPLY' });
    expect(state.document.clips.some((c) => c.missing)).toBe(false);
    expect(state.document.clips.filter((c) => c.sourceId !== 'source-practice')).toEqual(
      before.document.clips.filter((c) => c.sourceId !== 'source-practice'),
    );
    expect(editorReducer(state, { type: 'UNDO' }).document).toEqual(before.document);
  });

  it('requires selected audio and explicit acknowledgement for overlapping streams', () => {
    let state = createEditorState('edit-source-relink-review');
    state = editorReducer(state, { type: 'REPLACEMENT_ADOPT', value: true });
    state = editorReducer(state, { type: 'REPLACEMENT_STREAM', id: 'game', selected: false });
    state = editorReducer(state, { type: 'REPLACEMENT_STREAM', id: 'microphone', selected: false });
    expect(sourceReplacementReview(state)?.reasons).toContain('audio');
    state = editorReducer(state, { type: 'REPLACEMENT_STREAM', id: 'game', selected: true });
    state = editorReducer(state, { type: 'REPLACEMENT_STREAM', id: 'combined', selected: true });
    expect(sourceReplacementReview(state)?.reasons).toContain('overlap');
    state = editorReducer(state, { type: 'REPLACEMENT_OVERLAP', value: true });
    expect(sourceReplacementReview(state)?.canApply).toBe(true);
    state = editorReducer(state, { type: 'REPLACEMENT_APPLY' });
    expect(state.document.sources[0].selectedStreams).toEqual(['game', 'combined']);
  });

  it('seeds the exact two-second audio-only review preset without an undo entry', () => {
    const state = createEditorState('edit-source-relink-review');
    expect(state.document.clips).toHaveLength(2);
    expect(timelineEnd(state.document)).toBe(2);
    expect(state.playhead).toBe(0.5);
    expect(state.leftPanel).toBe('media');
    expect(state.document.tracks.filter((t) => t.kind === 'audio')).toHaveLength(2);
    expect(sourceReplacementReview(state)?.affectedClips).toHaveLength(2);
    expect(state.past).toHaveLength(0);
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

  it('uses supplied editor state and dispatch without replacing the host session', () => {
    const state = { ...createEditorState(), playhead: 12 };
    const dispatch = vi.fn();
    render(
      createElement(ThemeProvider, {
        locale: 'en',
        children: createElement(Editor, { state, dispatch, manageClock: false }),
      }),
    );
    expect(screen.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' })).toHaveValue('00:12.000');
    fireEvent.click(screen.getByRole('button', { name: 'Play (Space)' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'PLAY' });
    expect(screen.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' })).toHaveValue('00:12.000');
  });

  it('shows only compatible multi-selection controls and restores transforms for one video clip', () => {
    mount('edit-selected-clip');
    expect(screen.queryByRole('spinbutton', { name: 'Scale' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Linked selection' }));
    fireEvent.click(screen.getByRole('button', { name: /Summit Loop.mkv, V1/ }));
    expect(screen.getByRole('spinbutton', { name: 'Scale' })).toHaveDisplayValue('100');
  });

  it('commits a crossfade duration draft once and restores it with undo', () => {
    mount('edit-crossfade-popup');
    const duration = screen.getByRole('textbox', { name: 'Duration' });
    expect(duration).toHaveValue('00:00.800');
    fireEvent.change(duration, { target: { value: '00:01.600' } });
    fireEvent.blur(duration);
    expect(duration).toHaveValue('00:01.600');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' }));
    fireEvent.keyDown(screen.getAllByRole('button', { name: /Crossfade, 800 ms/ })[0], {
      key: 'Enter',
    });
    expect(screen.getByRole('textbox', { name: 'Duration' })).toHaveValue('00:00.800');
  });

  it('converts a selected transition, removes its overlap, and restores it through undo', () => {
    const { container } = mount('edit-crossfade-popup');
    fireEvent.click(screen.getByRole('button', { name: 'Convert to hard cut' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getAllByRole('button', { name: /Hard cut\. Enter/ })[0], {
      key: 'Enter',
    });
    expect(screen.getByRole('textbox', { name: 'Cut position' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove overlap' }));
    expect(container.querySelectorAll('.editor-junction')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' }));
    expect(container.querySelectorAll('.editor-junction')).toHaveLength(2);
  });

  it('reviews source identity and duration before enabling Apply, and cancels without an edit', () => {
    mount('edit-source-relink-review');
    const apply = screen.getByRole('button', { name: 'Apply' });
    expect(apply).toBeDisabled();
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Adopt changed content and establish its new identity',
      }),
    );
    expect(apply).toBeEnabled();
    fireEvent.change(screen.getByRole('combobox', { name: 'Replacement sample' }), {
      target: { value: 'short' },
    });
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Adopt changed content and establish its new identity',
      }),
    );
    expect(apply).toBeDisabled();
    expect(screen.getByText(/Replacement is too short/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' })).toBeDisabled();
  });

  it('opens missing-source review from the clip inspector and restores missing state with undo', () => {
    mount('edit-missing-media');
    const missing = screen.getByRole('button', { name: /Practice.mkv, V1/ });
    fireEvent.click(missing);
    fireEvent.doubleClick(missing);
    fireEvent.click(screen.getByRole('button', { name: 'Relink source' }));
    expect(screen.getByRole('dialog', { name: 'Relink source: Practice.mkv' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.queryByText('Source not found')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' }));
    expect(screen.getByText('Source not found')).toBeInTheDocument();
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
