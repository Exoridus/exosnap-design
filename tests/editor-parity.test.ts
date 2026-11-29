import { describe, expect, it } from 'vitest';
import {
  createEditorState,
  editorReducer,
  editorGainAt,
  editorClipValue,
  editorExportRange,
  editorProjectDirty,
} from '../src/mocks/editor';

describe('native Editor surface contracts', () => {
  it('keeps solo as monitoring state without consuming document undo', () => {
    const before = createEditorState();
    const solo = editorReducer(before, { type: 'TRACK_TOGGLE', id: 'track-audio', field: 'solo' });
    expect(solo.document.tracks.find((track) => track.id === 'track-audio')?.solo).toBe(true);
    expect(solo.past).toHaveLength(0);
  });

  it('commits bounded track gain once and refuses gain changes on a locked track', () => {
    let state = createEditorState('edit-mix');
    expect(state.document.tracks[1].gain).toBe(0);
    state = editorReducer(state, { type: 'TRACK_GAIN', id: 'track-audio', value: -9 });
    expect(state.document.tracks[1].gain).toBe(-9);
    expect(state.past).toHaveLength(1);
    state = editorReducer(state, { type: 'TRACK_TOGGLE', id: 'track-audio', field: 'locked' });
    expect(editorReducer(state, { type: 'TRACK_GAIN', id: 'track-audio', value: 6 })).toBe(state);
  });

  it('requires explicit overlap consent for ambiguous source streams and cancels the draft', () => {
    let state = createEditorState('edit-source-audio-choice');
    expect(state.sourceChoice).toMatchObject({
      sourceId: 'source-commentary',
      selectedStreams: [],
    });
    state = editorReducer(state, { type: 'SOURCE_CHOICE_STREAM', id: 'game', selected: true });
    state = editorReducer(state, {
      type: 'SOURCE_CHOICE_STREAM',
      id: 'microphone',
      selected: true,
    });
    expect(editorReducer(state, { type: 'SOURCE_CHOICE_APPLY' })).toBe(state);
    state = editorReducer(state, { type: 'SOURCE_CHOICE_CANCEL' });
    expect(state.sourceChoice).toBeNull();
    expect(state.document.sources[0].selectedStreams).toEqual([]);
    expect(state.past).toHaveLength(0);
  });

  it('applies a reviewed source choice as one undoable source edit', () => {
    let state = createEditorState('edit-source-audio-choice');
    expect(state.sourceChoice).toBeTruthy();
    state = editorReducer(state, { type: 'SOURCE_CHOICE_STREAM', id: 'game', selected: true });
    state = editorReducer(state, { type: 'SOURCE_CHOICE_APPLY' });
    expect(state.sourceChoice).toBeNull();
    expect(state.document.sources[0].selectedStreams).toEqual(['game']);
    expect(state.past).toHaveLength(1);
    expect(editorReducer(state, { type: 'UNDO' }).document.sources[0].selectedStreams).toEqual([]);
  });

  it('imports a fixture into the browser before explicitly placing it on the timeline', () => {
    let state = createEditorState('edit-media-empty');
    expect(state.document.sources).toHaveLength(0);
    state = editorReducer(state, { type: 'IMPORT_FIXTURE', fixture: 'intro' });
    expect(state.document.sources.map((source) => source.name)).toEqual(['Intro card.mp4']);
    expect(state.document.clips).toHaveLength(0);
    state = editorReducer(state, { type: 'PLACE_IMPORTED' });
    expect(state.document.clips).toHaveLength(2);
    expect(state.pendingImports).toEqual([]);
    expect(editorReducer(state, { type: 'UNDO' }).document.clips).toHaveLength(0);
  });

  it('places every selected audio stream on an unlocked track at the requested drop time', () => {
    let state = createEditorState('edit-media-empty');
    state = editorReducer(state, { type: 'IMPORT_FIXTURE', fixture: 'commentary' });
    state = editorReducer(state, { type: 'ADD_MEDIA', sourceId: 'source-commentary', at: 12 });
    expect(state.document.clips).toHaveLength(2);
    expect(state.document.clips.map((clip) => clip.start)).toEqual([12, 12]);
    expect(new Set(state.document.clips.map((clip) => clip.trackId)).size).toBe(2);
  });

  it('guards a dirty project and preserves it when the discard dialog is cancelled', () => {
    let state = createEditorState();
    expect(state.project.dialog).toBe('none');
    state = editorReducer(state, { type: 'MOVE', id: 'video-1', start: 3 });
    state = editorReducer(state, { type: 'PROJECT_REQUEST', action: 'new' });
    expect(state.project.dialog).toBe('discard');
    state = editorReducer(state, { type: 'PROJECT_CANCEL' });
    expect(state.document.clips.find((clip) => clip.id === 'video-1')?.start).toBe(3);
    expect(state.project.pendingAction).toBeNull();
  });

  it('saves a document snapshot, opens an empty project, and restores the saved project', () => {
    let state = createEditorState();
    expect(state.project.savedProjects).toEqual([]);
    state = editorReducer(state, { type: 'MOVE', id: 'video-1', start: 3 });
    state = editorReducer(state, { type: 'PROJECT_SAVE', name: 'Cut one.exoproj' });
    expect(state.project.savedProjects).toHaveLength(1);
    state = editorReducer(state, { type: 'PROJECT_REQUEST', action: 'new' });
    expect(state.document.clips).toHaveLength(0);
    state = editorReducer(state, { type: 'PROJECT_OPEN_SAVED', id: 'Cut one.exoproj' });
    expect(state.document.clips.find((clip) => clip.id === 'video-1')?.start).toBe(3);
    expect(state.past).toHaveLength(0);
  });

  it('keeps animation key times in source space when a clip is moved', () => {
    let state = createEditorState('edit-video-automation');
    const clip = state.document.clips.find((item) => item.id === 'video-2')!;
    expect(clip.keyframes?.scale).toHaveLength(2);
    state = editorReducer(state, { type: 'MOVE', id: clip.id, start: 48 });
    expect(state.document.clips.find((item) => item.id === clip.id)?.keyframes).toEqual(
      clip.keyframes,
    );
  });

  it('adds or removes a key at the playhead and uses auto-key for property edits', () => {
    let state = createEditorState('edit-video-automation');
    expect(state.autoKey).toBe(true);
    state = editorReducer(state, { type: 'SEEK', time: 50 });
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'video-2',
      field: 'scale',
      value: 120,
    });
    const clip = state.document.clips.find((item) => item.id === 'video-2')!;
    expect(clip.keyframes?.scale?.find((key) => key.time === 50)?.value).toBe(120);
    state = editorReducer(state, { type: 'KEYFRAME_TOGGLE', id: clip.id, field: 'scale' });
    expect(
      state.document.clips
        .find((item) => item.id === clip.id)
        ?.keyframes?.scale?.some((key) => key.time === 50),
    ).toBe(false);
  });

  it('keeps gain-envelope points bounded by source media and undoes one point edit', () => {
    let state = createEditorState('edit-audio-envelope');
    expect(state.document.clips.find((clip) => clip.id === 'audio-2')?.gainPoints).toHaveLength(3);
    state = editorReducer(state, { type: 'GAIN_POINT_SET', id: 'audio-2', time: 45, value: -12 });
    expect(
      state.document.clips
        .find((clip) => clip.id === 'audio-2')
        ?.gainPoints?.find((key) => key.time === 45)?.value,
    ).toBe(-12);
    expect(state.past).toHaveLength(1);
    expect(
      editorReducer(state, { type: 'GAIN_POINT_SET', id: 'audio-2', time: -2, value: -12 }),
    ).toBe(state);
  });

  it('loops within the I/O range instead of restarting at the timeline origin', () => {
    let state = createEditorState('edit-loop');
    expect(state.timeRange).toEqual({ start: 38, end: 60 });
    state = editorReducer(state, { type: 'SEEK', time: 59.8 });
    state = editorReducer(state, { type: 'PLAY' });
    state = editorReducer(state, { type: 'TICK', delta: 1 });
    expect(state.playhead).toBeCloseTo(38.8);
    expect(state.playing).toBe(true);
  });

  it('fails and retries export while retaining the prepared document snapshot', () => {
    let state = createEditorState('edit-export-failed');
    expect(state.exportJob.status).toBe('failed');
    state = editorReducer(state, { type: 'EXPORT_START' });
    expect(state.exportJob.status).toBe('running');
    const snapshot = state.exportJob.document;
    state = editorReducer(state, { type: 'MOVE', id: 'video-1', start: 3 });
    expect(state.exportJob.document).toEqual(snapshot);
    expect(state.exportJob.document?.clips.find((clip) => clip.id === 'video-1')?.start).toBe(0);
  });

  it('applies gain only inside the selected range while preserving clip geometry and existing keys', () => {
    let state = createEditorState('edit-audio-envelope');
    state = editorReducer(state, { type: 'TIME_RANGE', edge: 'start', value: 40 });
    state = editorReducer(state, { type: 'TIME_RANGE', edge: 'end', value: 42 });
    const before = state.document.clips.find((clip) => clip.id === 'audio-2')!;
    const oldGain = editorGainAt(before, 41);
    state = editorReducer(state, { type: 'RANGE_GAIN', value: -6 });
    const after = state.document.clips.find((clip) => clip.id === 'audio-2')!;
    expect(after.gain).toBe(0);
    expect(after.gainPoints).toEqual(before.gainPoints);
    expect([after.start, after.sourceIn, after.duration]).toEqual([38, 38, 57.2]);
    expect(editorGainAt(after, 39)).toBe(editorGainAt(before, 39));
    expect(editorGainAt(after, 41)).toBeCloseTo(oldGain - 6);
    expect(editorGainAt(after, 43)).toBe(editorGainAt(before, 43));
  });

  it('evaluates interpolation at the moved clip source time', () => {
    let state = createEditorState('edit-video-automation');
    state = editorReducer(state, { type: 'MOVE', id: 'video-2', start: 48 });
    const clip = state.document.clips.find((item) => item.id === 'video-2')!;
    expect(editorClipValue(clip, 'scale', 59)).toBeCloseTo(82.5);
  });

  it('uses the complete selected span for export rather than the longest clip duration', () => {
    let state = createEditorState();
    state = editorReducer(state, { type: 'SELECT', id: 'video-1' });
    state = editorReducer(state, { type: 'SELECT', id: 'video-3', additive: true });
    state = editorReducer(state, { type: 'EXPORT_OPTION', key: 'range', value: 'selected' });
    expect(editorExportRange(state)).toEqual({ start: 0, end: 159.2 });
  });

  it('does not dirty a saved project through monitoring and becomes clean after undo', () => {
    let state = createEditorState();
    state = editorReducer(state, { type: 'TRACK_TOGGLE', id: 'track-audio', field: 'solo' });
    expect(editorProjectDirty(state)).toBe(false);
    state = editorReducer(state, { type: 'MOVE', id: 'video-1', start: 4 });
    expect(editorProjectDirty(state)).toBe(true);
    state = editorReducer(state, { type: 'UNDO' });
    expect(editorProjectDirty(state)).toBe(false);
  });
});
