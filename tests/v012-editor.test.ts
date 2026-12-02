import { describe, expect, it } from 'vitest';
import {
  createEditorState,
  editorProjectDirty,
  editorReducer,
  sourceReplacementReview,
  type EditorState,
} from '../src/mocks/editor';

const complete = (state: EditorState) => {
  expect(state.project.operation).toBeTruthy();
  return editorReducer(state, {
    type: 'PROJECT_OPERATION_COMPLETE',
    id: state.project.operation?.id ?? -1,
  });
};

describe('v0.12 target editor transactions', () => {
  it('requires explicit development initialization and retains Current save behavior', () => {
    const current = createEditorState('v012-project-conflict');
    const saved = editorReducer(current, { type: 'PROJECT_SAVE', name: 'Current.exoproj' });
    expect(saved.project.savedProjects.map((project) => project.name)).toEqual(['Current.exoproj']);
    expect(saved.project.operation).toBeUndefined();
    expect(createEditorState('v012-multitrack').document.tracks).toHaveLength(2);
    expect(createEditorState('v012-multitrack', true).document.tracks).toHaveLength(4);
  });

  it('publishes the captured save while edits made during writing remain dirty', () => {
    let state = createEditorState('v012-project-ready', true);
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'audio-1',
      field: 'gain',
      value: -6,
    });
    state = editorReducer(state, { type: 'PROJECT_SAVE', name: 'Cut.exoproj', saveAs: true });
    expect(state.project.operation).toMatchObject({ kind: 'save', name: 'Cut.exoproj' });
    expect(state.project.savedProjects.some((project) => project.name === 'Cut.exoproj')).toBe(
      false,
    );
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'audio-1',
      field: 'gain',
      value: -9,
    });
    state = complete(state);
    expect(
      state.project.savedProjects
        .find((project) => project.name === 'Cut.exoproj')
        ?.document.clips.find((clip) => clip.id === 'audio-1')?.gain,
    ).toBe(-6);
    expect(state.document.clips.find((clip) => clip.id === 'audio-1')?.gain).toBe(-9);
    expect(editorProjectDirty(state)).toBe(true);
    state = editorReducer(state, { type: 'UNDO' });
    expect(editorProjectDirty(state)).toBe(false);
  });

  it('keeps the previous saved project and edits after a failed write, then retries', () => {
    let state = createEditorState('v012-project-save-failed', true);
    const saved = state.project.savedProjects;
    const document = state.document;
    state = editorReducer(state, { type: 'PROJECT_SAVE', name: state.project.name });
    expect(state.project.operation?.kind).toBe('save');
    state = complete(state);
    expect(state.project.dialog).toBe('error');
    expect(state.project.savedProjects).toEqual(saved);
    expect(state.document).toBe(document);
    expect(editorProjectDirty(state)).toBe(true);
    state = complete(editorReducer(state, { type: 'PROJECT_SAVE', name: state.project.name }));
    expect(state.project.dialog).toBe('none');
    expect(editorProjectDirty(state)).toBe(false);
  });

  it('requires a new destination after an external conflict and preserves the existing file', () => {
    let state = createEditorState('v012-project-conflict', true);
    const prior = state.project.savedProjects[0];
    state = complete(editorReducer(state, { type: 'PROJECT_SAVE', name: state.project.name }));
    expect(state.project.errorKind).toBe('conflict');
    expect(state.project.savedProjects[0]).toEqual(prior);
    state = complete(
      editorReducer(state, { type: 'PROJECT_SAVE', name: 'Ridge Run copy.exoproj', saveAs: true }),
    );
    expect(state.project.savedProjects).toHaveLength(2);
    expect(state.project.savedProjects[0]).toEqual(prior);
    expect(state.project.path).toBe('Ridge Run copy.exoproj');
    expect(editorProjectDirty(state)).toBe(false);
  });

  it('retains the recovery checkpoint through open and cancelled Save As until explicit save succeeds', () => {
    let state = createEditorState('v012-project-recovery', true);
    expect(state.project.recovery).not.toBeNull();
    state = complete(editorReducer(state, { type: 'PROJECT_REQUEST', action: 'recover' }));
    expect(state.project.recovered).toBe(true);
    expect(state.project.path).toBeNull();
    expect(state.project.recovery).not.toBeNull();
    expect(editorProjectDirty(state)).toBe(true);
    state = editorReducer(state, { type: 'PROJECT_SAVE', name: state.project.name });
    expect(state.project.dialog).toBe('save');
    state = editorReducer(state, { type: 'PROJECT_CANCEL' });
    expect(state.project.recovery).not.toBeNull();
    state = complete(
      editorReducer(state, { type: 'PROJECT_SAVE', name: 'Recovered cut.exoproj', saveAs: true }),
    );
    expect(state.project.recovery).toBeNull();
    expect(editorProjectDirty(state)).toBe(false);
  });

  it('rejects stale operation replies and refuses to replace an edited workspace after open starts', () => {
    let state = createEditorState('v012-project-ready', true);
    state = editorReducer(state, { type: 'PROJECT_OPEN_SAVED', id: 'Ridge Run.exoproj' });
    expect(state.project.operation?.kind).toBe('open');
    const ignored = editorReducer(state, { type: 'PROJECT_OPERATION_COMPLETE', id: -1 });
    expect(ignored).toBe(state);
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'audio-1',
      field: 'gain',
      value: -8,
    });
    state = complete(state);
    expect(state.project.errorKind).toBe('changed');
    expect(state.document.clips.find((clip) => clip.id === 'audio-1')?.gain).toBe(-8);
    expect(state.past).toHaveLength(1);
  });

  it('leaves the workspace and saved baseline intact when a project cannot be validated', () => {
    let state = createEditorState('v012-project-ready', true);
    state.project.savedProjects.push({
      ...state.project.savedProjects[0],
      id: 'Future.exoproj',
      name: 'Future.exoproj',
      status: 'unsupported',
    });
    const document = state.document;
    const baseline = state.project.savedDocument;
    state = complete(editorReducer(state, { type: 'PROJECT_OPEN_SAVED', id: 'Future.exoproj' }));
    expect(state.project.errorKind).toBe('unsupported');
    expect(state.document).toBe(document);
    expect(state.project.savedDocument).toBe(baseline);
  });

  it('rechecks discard consent after an intervening authored edit', () => {
    let state = createEditorState('v012-project-ready', true);
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'audio-1',
      field: 'gain',
      value: -6,
    });
    state = editorReducer(state, { type: 'PROJECT_REQUEST', action: 'new' });
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'audio-1',
      field: 'gain',
      value: -9,
    });
    state = editorReducer(state, { type: 'PROJECT_DISCARD' });
    expect(state.project.errorKind).toBe('changed');
    expect(state.document.clips).toHaveLength(6);
  });

  it('counts Auto Crossfade as authored project state while monitoring and view remain clean', () => {
    let state = createEditorState('v012-project-ready', true);
    expect(state.crossfade).toBe(true);
    state = editorReducer(state, { type: 'TRACK_TOGGLE', id: 'track-audio', field: 'solo' });
    state = editorReducer(state, { type: 'TRACK_COLLAPSE', id: 'track-audio' });
    expect(editorProjectDirty(state)).toBe(false);
    state = editorReducer(state, { type: 'OPTION', key: 'crossfade', value: false });
    expect(editorProjectDirty(state)).toBe(true);
  });

  it('rejects project consent after authored settings change even when restored before completion', () => {
    let opening = createEditorState('v012-project-ready', true);
    opening = editorReducer(opening, { type: 'PROJECT_OPEN_SAVED', id: 'Ridge Run.exoproj' });
    opening = editorReducer(opening, { type: 'OPTION', key: 'crossfade', value: false });
    opening = editorReducer(opening, { type: 'OPTION', key: 'crossfade', value: true });
    expect(complete(opening).project.errorKind).toBe('changed');

    let discarding = createEditorState('v012-project-ready', true);
    discarding = editorReducer(discarding, { type: 'OPTION', key: 'crossfade', value: false });
    discarding = editorReducer(discarding, { type: 'PROJECT_REQUEST', action: 'new' });
    discarding = editorReducer(discarding, { type: 'OPTION', key: 'crossfade', value: true });
    discarding = editorReducer(discarding, { type: 'OPTION', key: 'crossfade', value: false });
    const refused = editorReducer(discarding, { type: 'PROJECT_DISCARD' });
    expect(refused.project.errorKind).toBe('changed');
    expect(refused.document.clips).toHaveLength(6);
  });

  it('does not retire an unrelated recovery when saving the current workspace', () => {
    let state = createEditorState('v012-project-ready', true);
    state.project.recovery = structuredClone(state.document);
    state = complete(editorReducer(state, { type: 'PROJECT_SAVE', name: state.project.name }));
    expect(state.project.recovery).not.toBeNull();
  });

  it('saves authored tracks while retaining live monitoring and resets monitoring on open or recovery', () => {
    let state = createEditorState('v012-project-ready', true);
    state = editorReducer(state, { type: 'TRACK_TOGGLE', id: 'track-audio', field: 'solo' });
    state = editorReducer(state, { type: 'TRACK_COLLAPSE', id: 'track-audio' });
    const liveTracks = state.document.tracks;
    state.project.recovery = structuredClone(state.document);
    state = complete(editorReducer(state, { type: 'PROJECT_SAVE', name: state.project.name }));
    expect(state.document.tracks).toBe(liveTracks);
    expect(state.document.tracks.find((track) => track.id === 'track-audio')).toMatchObject({
      solo: true,
      collapsed: true,
    });
    expect(
      state.project.savedProjects[0].document.tracks.find((track) => track.id === 'track-audio'),
    ).toMatchObject({ solo: false, collapsed: false });
    state = complete(editorReducer(state, { type: 'PROJECT_OPEN_SAVED', id: state.project.name }));
    expect(state.document.tracks.find((track) => track.id === 'track-audio')).toMatchObject({
      solo: false,
      collapsed: false,
    });
    state = complete(editorReducer(state, { type: 'PROJECT_REQUEST', action: 'recover' }));
    expect(state.document.tracks.find((track) => track.id === 'track-audio')).toMatchObject({
      solo: false,
      collapsed: false,
    });
  });

  it('creates a fresh typed workspace that can import and place video with audio', () => {
    let state = createEditorState('v012-multitrack', true);
    state = editorReducer(state, { type: 'PROJECT_REQUEST', action: 'new' });
    expect(state.document.tracks.map((track) => track.kind)).toEqual(['video', 'audio']);
    state = editorReducer(state, { type: 'IMPORT_FIXTURE', fixture: 'intro' });
    state = editorReducer(state, { type: 'PLACE_IMPORTED' });
    expect(state.document.clips).toHaveLength(2);
    expect(state.document.tracks.map((track) => track.kind)).toEqual(['video', 'audio']);
    expect(editorProjectDirty(state)).toBe(true);
  });
});

describe('v0.12 target track and relink boundaries', () => {
  it('retains workspace review consent when only project interaction settings change', () => {
    let deleting = createEditorState('v012-multitrack', true);
    deleting = editorReducer(deleting, { type: 'TRACK_DELETE_REQUEST', id: 'track-mic' });
    deleting = editorReducer(deleting, { type: 'OPTION', key: 'crossfade', value: false });
    deleting = editorReducer(deleting, { type: 'TRACK_DELETE_CONFIRM' });
    expect(deleting.document.tracks.some((track) => track.id === 'track-mic')).toBe(false);

    let relinking = createEditorState('v012-project-missing', true);
    relinking = editorReducer(relinking, { type: 'RELINK', sourceId: 'source-practice' });
    relinking = editorReducer(relinking, { type: 'OPTION', key: 'crossfade', value: false });
    expect(sourceReplacementReview(relinking)?.canApply).toBe(true);
  });

  it('reorders only within a track kind and refuses locked track moves', () => {
    let state = createEditorState('v012-multitrack', true);
    expect(state.document.tracks.map((track) => track.id)).toEqual([
      'track-overlay',
      'track-video',
      'track-audio',
      'track-mic',
    ]);
    expect(editorReducer(state, { type: 'TRACK_REORDER', id: 'track-audio', direction: -1 })).toBe(
      state,
    );
    state = editorReducer(state, { type: 'TRACK_REORDER', id: 'track-mic', direction: -1 });
    expect(state.document.tracks.map((track) => track.id)).toEqual([
      'track-overlay',
      'track-video',
      'track-mic',
      'track-audio',
    ]);
    expect(state.past).toHaveLength(1);
    state = editorReducer(state, { type: 'TRACK_TOGGLE', id: 'track-mic', field: 'locked' });
    expect(editorReducer(state, { type: 'TRACK_REORDER', id: 'track-mic', direction: 1 })).toBe(
      state,
    );
  });

  it('confirms nonempty track deletion against the reviewed revision and preserves source files', () => {
    let state = createEditorState('v012-multitrack', true);
    state = editorReducer(state, { type: 'TRACK_DELETE_REQUEST', id: 'track-mic' });
    expect(state).toBeDefined();
    expect(state.trackDelete?.id).toBe('track-mic');
    expect(state.document.clips.some((clip) => clip.trackId === 'track-mic')).toBe(true);
    const sources = state.document.sources;
    state = editorReducer(state, { type: 'TRACK_DELETE_CONFIRM' });
    expect(state.document.tracks.some((track) => track.id === 'track-mic')).toBe(false);
    expect(state.document.sources).toEqual(sources);
    expect(state.past).toHaveLength(1);
    state = editorReducer(state, { type: 'UNDO' });
    expect(state.document.clips.some((clip) => clip.trackId === 'track-mic')).toBe(true);
    state = editorReducer(state, { type: 'TRACK_DELETE_REQUEST', id: 'track-mic' });
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'audio-1',
      field: 'gain',
      value: -6,
    });
    const changed = state.document;
    state = editorReducer(state, { type: 'TRACK_DELETE_CONFIRM' });
    expect(state.document).toBe(changed);
  });

  it('blocks a stale or locked relink and applies a renewed review once without changing clip IDs', () => {
    let state = createEditorState('v012-project-missing', true);
    state = editorReducer(state, { type: 'RELINK', sourceId: 'source-practice' });
    expect(sourceReplacementReview(state)?.canApply).toBe(true);
    state = editorReducer(state, { type: 'TRACK_TOGGLE', id: 'track-audio', field: 'locked' });
    expect(sourceReplacementReview(state)?.canApply).toBe(false);
    state = editorReducer(state, { type: 'TRACK_TOGGLE', id: 'track-audio', field: 'locked' });
    state = editorReducer(state, {
      type: 'CLIP_PROPERTY',
      id: 'audio-1',
      field: 'gain',
      value: -6,
    });
    expect(sourceReplacementReview(state)?.reasons).toContain('stale');
    state = editorReducer(state, { type: 'REPLACEMENT_REVIEW' });
    const ids = state.document.clips.map((clip) => clip.id);
    const before = state.past.length;
    state = editorReducer(state, { type: 'REPLACEMENT_APPLY' });
    expect(
      state.document.sources.find((source) => source.id === 'source-practice')?.available,
    ).toBe(true);
    expect(state.document.clips.map((clip) => clip.id)).toEqual(ids);
    expect(state.past).toHaveLength(before + 1);
    state = editorReducer(state, { type: 'UNDO' });
    expect(
      state.document.sources.find((source) => source.id === 'source-practice')?.available,
    ).toBe(false);
  });
});
