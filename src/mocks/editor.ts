export const FRAME = 1 / 30;
export type TrackKind = 'video' | 'audio';
export interface EditorAudioStream {
  id: string;
  name: string;
  role: 'game' | 'microphone' | 'mix';
  channels: number;
  overlapsWith: string[];
}
export interface EditorSource {
  id: string;
  name: string;
  path: string;
  kind: TrackKind;
  duration: number;
  fingerprint: string;
  available: boolean;
  audioStreams: EditorAudioStream[];
  selectedStreams: string[];
  overlapConfirmed: boolean;
  width?: number;
  height?: number;
  fps?: number;
}
export type ReplacementCandidate = 'recovered' | 'changed' | 'short';
export interface EditorSourceReplacement {
  sourceId: string;
  candidate: ReplacementCandidate;
  adoptChangedBytes: boolean;
  selectedStreams: string[];
  overlapConfirmed: boolean;
  reviewRevision: number;
}
export type SourceReplacementIssue = 'identity' | 'duration' | 'audio' | 'overlap';
export interface EditorTrack {
  id: string;
  name: string;
  kind: TrackKind;
  muted: boolean;
  solo: boolean;
  locked: boolean;
}
export interface EditorClip {
  id: string;
  sourceId: string;
  trackId: string;
  name: string;
  start: number;
  duration: number;
  sourceIn: number;
  sourceDuration: number;
  linkedGroup: string;
  missing: boolean;
  gain: number;
  opacity: number;
  scale: number;
  rotation: number;
  x: number;
  y: number;
  seed: number;
}
export type JunctionCurve = 'linear' | 'smooth' | 'bias';
export interface EditorJunction {
  id: string;
  outgoing: string;
  incoming: string;
  trackId: string;
  linkedGroup: string;
  kind: 'crossfade' | 'hard-cut';
  start: number;
  end: number;
  cut: number;
  curve: JunctionCurve;
  bias: number;
  audioLaw: 'equal-gain' | 'equal-power';
}
export interface EditorDocument {
  sources: EditorSource[];
  tracks: EditorTrack[];
  clips: EditorClip[];
  junctions: EditorJunction[];
}
interface HistoryEntry {
  document: EditorDocument;
  selection: string[];
  selectedJunction: string | null;
}
export interface ExportOptions {
  format: string;
  size: string;
  range: string;
  audio: string;
  filename: string;
}
export interface EditorState {
  document: EditorDocument;
  selection: string[];
  selectedJunction: string | null;
  junctionPopup: string | null;
  sourceReplacement: EditorSourceReplacement | null;
  past: HistoryEntry[];
  future: HistoryEntry[];
  playhead: number;
  playing: boolean;
  zoom: number;
  nextId: number;
  snapping: boolean;
  ripple: boolean;
  linked: boolean;
  loop: boolean;
  crossfade: boolean;
  leftPanel: 'none' | 'project' | 'media';
  rightPanel: 'none' | 'details' | 'mix' | 'export';
  exportOptions: ExportOptions;
  exportJob: { status: 'idle' | 'running' | 'complete' | 'cancelled'; progress: number };
}
export type EditorAction =
  | { type: 'LOAD'; scenario: string }
  | { type: 'SELECT'; id: string; additive?: boolean }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'PLAY' }
  | { type: 'STOP' }
  | { type: 'SEEK'; time: number }
  | { type: 'TICK'; delta: number }
  | { type: 'ZOOM'; value: number }
  | { type: 'MOVE'; id: string; start: number; trackId?: string }
  | { type: 'TRIM'; id: string; edge: 'start' | 'end'; time: number }
  | { type: 'SPLIT' }
  | { type: 'DELETE'; ripple?: boolean }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'JUNCTION_CREATE'; outgoing: string; duration?: number }
  | { type: 'JUNCTION_SELECT'; id: string; open?: boolean }
  | { type: 'JUNCTION_CLOSE' }
  | {
      type: 'JUNCTION_TIME';
      id: string;
      field: 'start' | 'end' | 'duration' | 'cut';
      value: number;
    }
  | { type: 'JUNCTION_CURVE'; id: string; curve: JunctionCurve; bias?: number }
  | { type: 'JUNCTION_AUDIO_LAW'; id: string; value: EditorJunction['audioLaw'] }
  | { type: 'JUNCTION_CONVERT'; id: string }
  | { type: 'JUNCTION_REMOVE_OVERLAP'; id: string }
  | {
      type: 'CLIP_PROPERTY';
      id: string;
      field: 'gain' | 'opacity' | 'scale' | 'rotation' | 'x' | 'y';
      value: number;
    }
  | { type: 'TRACK_ADD'; kind: TrackKind }
  | { type: 'TRACK_TOGGLE'; id: string; field: 'muted' | 'solo' | 'locked' }
  | { type: 'TRACK_REORDER'; id: string; direction: -1 | 1 }
  | { type: 'OPTION'; key: 'snapping' | 'ripple' | 'linked' | 'loop' | 'crossfade'; value: boolean }
  | { type: 'LEFT_PANEL'; panel: EditorState['leftPanel'] }
  | { type: 'RIGHT_PANEL'; panel: EditorState['rightPanel'] }
  | { type: 'EXPORT_OPTION'; key: keyof ExportOptions; value: string }
  | { type: 'EXPORT_START' }
  | { type: 'EXPORT_CANCEL' }
  | { type: 'EXPORT_TICK'; delta: number }
  | { type: 'ADD_MEDIA'; name?: string; sourceId?: string }
  | { type: 'RELINK'; sourceId?: string }
  | { type: 'REPLACEMENT_CHOOSE'; candidate: ReplacementCandidate }
  | { type: 'REPLACEMENT_ADOPT'; value: boolean }
  | { type: 'REPLACEMENT_STREAM'; id: string; selected: boolean }
  | { type: 'REPLACEMENT_OVERLAP'; value: boolean }
  | { type: 'REPLACEMENT_REVIEW' }
  | { type: 'REPLACEMENT_APPLY' }
  | { type: 'REPLACEMENT_CANCEL' };

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
const frame = (n: number) => Math.round(n * 30) / 30;
// SHA-256 of explicit synthetic fixture labels, not hashes of user media.
const sourceFingerprints = {
  ridge: 'b7293d17d6c164f0641c97e58b9a6449f82324c84d76251c4ca7f82fcf34767f',
  summit: 'a43bea6afb17c152fe66830200a89d25a18d669b438c00a26a59314338bbf415',
  practice: '2a13d1a19058366fe5a765f1294f5393de2e1b0d44520e11ee29ae01572bb4bf',
  commentary: 'dd49c0a5f34a1aa54525531daa3000dd4dc8cf4d61de4ea6c39c2bc2bd30ff71',
  changed: '8b1b32c9eb72fd6a12e44a0d8abd77cfa383098dcb01784ef195a517af8d2020',
  short: '284606713e204bdbec6b536b91823ba6db758e81363e3592f3b62139a768e64b',
};
function fixtureSource(
  key: 'ridge' | 'summit' | 'practice' | 'commentary',
  name: string,
  kind: TrackKind,
  duration: number,
): EditorSource {
  const audioStreams: EditorAudioStream[] = [
    { id: 'game', name: 'Game', role: 'game', channels: 2, overlapsWith: [] },
  ];
  if (key === 'commentary')
    audioStreams.push({
      id: 'microphone',
      name: 'Microphone',
      role: 'microphone',
      channels: 2,
      overlapsWith: [],
    });
  return {
    id: `source-${key}`,
    name,
    path: `Sample recordings/${name}`,
    kind,
    duration,
    fingerprint: sourceFingerprints[key],
    available: true,
    audioStreams,
    selectedStreams: audioStreams.map((stream) => stream.id),
    overlapConfirmed: false,
    ...(kind === 'video' ? { width: 1920, height: 1080, fps: 30 } : {}),
  };
}

export function sourceReplacementReview(state: EditorState) {
  const draft = state.sourceReplacement;
  const source = state.document.sources.find((item) => item.id === draft?.sourceId);
  if (!draft || !source) return null;
  const affectedClips = state.document.clips.filter((clip) => clip.sourceId === source.id);
  const requiredSourceEnd = Math.max(
    0,
    ...affectedClips.map((clip) => clip.sourceIn + clip.duration),
  );
  const audioStreams = source.audioStreams
    .filter((stream) => draft.candidate !== 'changed' || stream.id !== 'combined')
    .map((stream) => ({ ...stream, overlapsWith: [...stream.overlapsWith] }));
  if (draft.candidate === 'changed' && audioStreams.length)
    audioStreams.push({
      id: 'combined',
      name: 'Combined mix',
      role: 'mix',
      channels: 2,
      overlapsWith: audioStreams.map((stream) => stream.id),
    });
  const candidate = {
    path: `Sample replacements/${source.name.replace(/\.(\w+)$/, ` ${draft.candidate}.$1`)}`,
    fingerprint:
      draft.candidate === 'recovered' ? source.fingerprint : sourceFingerprints[draft.candidate],
    duration:
      draft.candidate === 'short' ? Math.max(FRAME, requiredSourceEnd - 1) : source.duration,
    audioStreams,
  };
  const selectedStreams = draft.selectedStreams.filter((id) =>
    audioStreams.some((stream) => stream.id === id),
  );
  const identityChanged = source.fingerprint !== candidate.fingerprint;
  const overlapRequired = audioStreams.some(
    (stream) =>
      selectedStreams.includes(stream.id) &&
      stream.overlapsWith.some((id) => selectedStreams.includes(id)),
  );
  const reasons: SourceReplacementIssue[] = [];
  if (candidate.duration + 1e-8 < requiredSourceEnd) reasons.push('duration');
  if (identityChanged && !draft.adoptChangedBytes) reasons.push('identity');
  if (audioStreams.length && selectedStreams.length === 0) reasons.push('audio');
  if (overlapRequired && !draft.overlapConfirmed) reasons.push('overlap');
  return {
    source,
    candidate,
    affectedClips,
    requiredSourceEnd,
    identityChanged,
    overlapRequired,
    selectedStreams,
    reasons,
    canApply: reasons.length === 0,
  };
}

function replacementDraft(
  source: EditorSource,
  candidate: ReplacementCandidate = 'recovered',
): EditorSourceReplacement {
  return {
    sourceId: source.id,
    candidate,
    adoptChangedBytes: false,
    selectedStreams: [...source.selectedStreams],
    overlapConfirmed: false,
    reviewRevision: 0,
  };
}
export function timelineEnd(document: EditorDocument): number {
  return Math.max(0, ...document.clips.map((c) => c.start + c.duration));
}
export function timelineTimeAt(
  clientX: number,
  geometry: { left: number; width: number; logicalWidth: number; scrollLeft: number },
  pixelsPerSecond: number,
  headerWidth = 168,
): number {
  const logicalX =
    ((clientX - geometry.left) * geometry.logicalWidth) / Math.max(1, geometry.width);
  return (logicalX + geometry.scrollLeft - headerWidth) / pixelsPerSecond;
}
export function timecode(time: number): string {
  const ms = Math.max(0, Math.round(time * 1000));
  return `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}
export function parseTimecode(value: string): number | null {
  const match = /^(?:(\d+):)?(\d{1,2})(?:[.,](\d{1,3}))?$/.exec(value.trim());
  if (!match) return null;
  return (
    Number(match[1] || 0) * 60 + Number(match[2]) + Number((match[3] || '0').padEnd(3, '0')) / 1000
  );
}
export function createEditorState(scenario = 'edit-default'): EditorState {
  const sources = [
    fixtureSource('ridge', 'Ridge Run.mkv', 'video', 180),
    fixtureSource('summit', 'Summit Loop.mkv', 'video', 180),
  ];
  const tracks: EditorTrack[] = [
    { id: 'track-video', name: 'V1', kind: 'video', muted: false, solo: false, locked: false },
    { id: 'track-audio', name: 'A1 Game', kind: 'audio', muted: false, solo: false, locked: false },
  ];
  const clips: EditorClip[] = [];
  for (const [index, start, duration] of [
    [1, 0, 38],
    [2, 38, 57.2],
    [3, 95.2, 64],
  ]) {
    for (const kind of ['video', 'audio'] as const)
      clips.push({
        id: `${kind}-${index}`,
        sourceId: index === 3 ? 'source-summit' : 'source-ridge',
        trackId: `track-${kind}`,
        name: index === 3 ? 'Summit Loop.mkv' : 'Ridge Run.mkv',
        start,
        duration,
        sourceIn: index === 2 ? 38 : 0,
        sourceDuration: 180,
        linkedGroup: `pair-${index}`,
        missing: false,
        gain: 0,
        opacity: 100,
        scale: 100,
        rotation: 0,
        x: 0,
        y: 0,
        seed: index,
      });
  }
  const state: EditorState = {
    document: { sources, tracks, clips, junctions: [] },
    selection: [],
    selectedJunction: null,
    junctionPopup: null,
    sourceReplacement: null,
    past: [],
    future: [],
    playhead: 42.5,
    playing: false,
    zoom: 1,
    nextId: 10,
    snapping: true,
    ripple: false,
    linked: true,
    loop: false,
    crossfade: false,
    leftPanel: 'none',
    rightPanel: 'none',
    exportOptions: {
      format: 'mkv',
      size: '1080',
      range: 'entire',
      audio: 'stereo',
      filename: 'Ridge Run — edit',
    },
    exportJob: { status: 'idle', progress: 0 },
  };
  switch (scenario) {
    case 'edit-empty':
    case 'editor-empty':
      state.document.clips = [];
      state.playhead = 0;
      state.leftPanel = 'project';
      break;
    case 'edit-missing-media':
    case 'editor-missing-media': {
      const practice = {
        ...fixtureSource('practice', 'Practice.mkv', 'video', 30),
        available: false,
        width: 2560,
        height: 1440,
        fps: 60,
      };
      state.document.sources.push(practice);
      state.document.clips.push(
        ...(['video', 'audio'] as const).map((kind) => ({
          ...clips[kind === 'video' ? 0 : 1],
          id: `${kind}-missing`,
          sourceId: practice.id,
          name: practice.name,
          start: 159.2,
          duration: 30,
          sourceIn: 0,
          sourceDuration: 30,
          linkedGroup: 'pair-missing',
          missing: true,
          seed: 9,
        })),
      );
      break;
    }
    case 'edit-multitrack':
    case 'editor-multitrack':
      state.document.sources.push({
        ...fixtureSource('commentary', 'Commentary.wav', 'audio', 180),
        selectedStreams: ['microphone'],
      });
      state.document.tracks.push({
        id: 'track-mic',
        name: 'A2 Mic',
        kind: 'audio',
        muted: false,
        solo: false,
        locked: false,
      });
      state.document.clips.push({
        ...clips[1],
        id: 'audio-mic',
        sourceId: 'source-commentary',
        trackId: 'track-mic',
        name: 'Commentary.wav',
        start: 12,
        duration: 128,
        linkedGroup: 'mic',
        seed: 7,
      });
      break;
    case 'edit-selected-clip':
    case 'edit-inspector':
    case 'editor-selected-clip-inspector':
      state.selection = ['video-3', 'audio-3'];
      state.rightPanel = 'details';
      break;
    case 'edit-project':
      state.leftPanel = 'project';
      break;
    case 'edit-media':
      state.leftPanel = 'media';
      break;
    case 'edit-mix':
      state.rightPanel = 'mix';
      break;
    case 'edit-export':
    case 'edit-export-review':
      state.rightPanel = 'export';
      break;
    case 'edit-export-running':
      state.rightPanel = 'export';
      state.exportJob = { status: 'running', progress: 38 };
      break;
    case 'edit-export-complete':
      state.rightPanel = 'export';
      state.exportJob = { status: 'complete', progress: 100 };
      break;
    case 'edit-playing':
      state.playing = true;
      break;
    case 'edit-source-relink-review': {
      const source = fixtureSource('commentary', 'Commentary.mkv', 'audio', 2);
      state.document.sources = [source];
      state.document.tracks.push({
        id: 'track-mic',
        name: 'A2 Microphone',
        kind: 'audio',
        muted: false,
        solo: false,
        locked: false,
      });
      state.document.clips = ['track-audio', 'track-mic'].map((trackId, index) => ({
        ...clips[1],
        id: `audio-commentary-${index}`,
        sourceId: source.id,
        trackId,
        name: source.name,
        start: 0,
        duration: 2,
        sourceIn: 0,
        sourceDuration: 2,
        linkedGroup: 'commentary',
        seed: 17 + index,
      }));
      state.playhead = 0.5;
      state.leftPanel = 'media';
      state.sourceReplacement = replacementDraft(source, 'changed');
      break;
    }
    case 'edit-crossfade-popup':
    case 'edit-transition-selected': {
      const seeded = editorReducer(state, {
        type: 'JUNCTION_CREATE',
        outgoing: 'video-2',
        duration: 0.8,
      });
      return {
        ...seeded,
        past: [],
        future: [],
        rightPanel: scenario === 'edit-transition-selected' ? 'details' : 'none',
        junctionPopup: scenario === 'edit-crossfade-popup' ? seeded.selectedJunction : null,
      };
    }
  }
  return state;
}
function affected(state: EditorState, id: string): EditorClip[] {
  const clip = state.document.clips.find((c) => c.id === id);
  return clip
    ? state.document.clips.filter(
        (c) => c.id === id || (state.linked && c.linkedGroup === clip.linkedGroup),
      )
    : [];
}
function unlocked(state: EditorState, clips: EditorClip[]): boolean {
  return (
    clips.length > 0 &&
    clips.every((c) => !state.document.tracks.find((t) => t.id === c.trackId)?.locked)
  );
}
function junctionPairs(state: EditorState, outgoingId: string) {
  const outgoing = affected(state, outgoingId);
  const pairs: { outgoing: EditorClip; incoming: EditorClip; maximumEnd: number }[] = [];
  for (const clip of outgoing) {
    const incoming = state.document.clips
      .filter((c) => c.trackId === clip.trackId && c.start > clip.start)
      .sort((a, b) => a.start - b.start)[0];
    if (
      !incoming ||
      clip.missing ||
      incoming.missing ||
      !unlocked(state, [clip, incoming]) ||
      incoming.start > clip.start + clip.duration + 1e-8 ||
      state.document.junctions.some((j) => j.outgoing === clip.id)
    )
      return [];
    const maximumEnd = Math.min(
      clip.start + clip.sourceDuration - clip.sourceIn,
      incoming.start + incoming.duration - FRAME,
    );
    if (maximumEnd - incoming.start < FRAME - 1e-8) return [];
    pairs.push({ outgoing: clip, incoming, maximumEnd });
  }
  return pairs;
}
export function canCreateCrossfade(state: EditorState, outgoingId?: string): boolean {
  return Boolean(outgoingId && junctionPairs(state, outgoingId).length);
}
export function junctionGains(junction: EditorJunction, time: number, audio = false) {
  const phase = clamp(
    (time - junction.start) / Math.max(FRAME, junction.end - junction.start),
    0,
    1,
  );
  const progress =
    junction.kind === 'hard-cut'
      ? Number(time >= junction.cut)
      : junction.curve === 'smooth'
        ? phase * phase * (3 - 2 * phase)
        : junction.curve === 'bias'
          ? phase ** (2 ** (-junction.bias * 3))
          : phase;
  if (audio && junction.audioLaw === 'equal-power') {
    if (progress === 0) return { incoming: 0, outgoing: 1 };
    if (progress === 1) return { incoming: 1, outgoing: 0 };
    return {
      incoming: Math.sin((progress * Math.PI) / 2),
      outgoing: Math.cos((progress * Math.PI) / 2),
    };
  }
  return { incoming: progress, outgoing: 1 - progress };
}
function normalizeJunctions(document: EditorDocument): EditorDocument {
  return {
    ...document,
    junctions: document.junctions.flatMap((junction) => {
      const outgoing = document.clips.find((c) => c.id === junction.outgoing);
      const incoming = document.clips.find((c) => c.id === junction.incoming);
      if (
        !outgoing ||
        !incoming ||
        outgoing.trackId !== incoming.trackId ||
        outgoing.start >= incoming.start ||
        document.clips.some(
          (c) =>
            c.trackId === outgoing.trackId && c.start > outgoing.start && c.start < incoming.start,
        )
      )
        return [];
      const start = incoming.start;
      const end = outgoing.start + outgoing.duration;
      if (end - start < FRAME - 1e-8 || end > incoming.start + incoming.duration + 1e-8) return [];
      return [
        {
          ...junction,
          trackId: outgoing.trackId,
          start,
          end,
          cut: clamp(junction.cut + (start - junction.start), start, end),
        },
      ];
    }),
  };
}
function linkedJunctions(state: EditorState, id: string) {
  const junction = state.document.junctions.find((j) => j.id === id);
  return junction
    ? state.document.junctions.filter(
        (j) => j.id === id || (state.linked && j.linkedGroup === junction.linkedGroup),
      )
    : [];
}
function junctionsUnlocked(state: EditorState, junctions: EditorJunction[]) {
  return (
    junctions.length > 0 &&
    junctions.every((j) => !state.document.tracks.find((t) => t.id === j.trackId)?.locked)
  );
}
function commit(
  state: EditorState,
  document: EditorDocument,
  selection = state.selection,
  selectedJunction = state.selectedJunction,
): EditorState {
  document = normalizeJunctions(document);
  if (JSON.stringify(document) === JSON.stringify(state.document)) return state;
  return {
    ...state,
    document,
    selection,
    selectedJunction: document.junctions.some((j) => j.id === selectedJunction)
      ? selectedJunction
      : null,
    junctionPopup: document.junctions.some((j) => j.id === state.junctionPopup)
      ? state.junctionPopup
      : null,
    crossfade: document.junctions.some((j) => j.kind === 'crossfade'),
    playhead: Math.min(state.playhead, timelineEnd(document)),
    playing: state.playing && timelineEnd(document) > 0,
    past: [
      ...state.past,
      {
        document: state.document,
        selection: state.selection,
        selectedJunction: state.selectedJunction,
      },
    ].slice(-100),
    future: [],
  };
}
export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  const end = timelineEnd(state.document);
  switch (action.type) {
    case 'LOAD':
      return createEditorState(action.scenario);
    case 'SELECT': {
      const ids = affected(state, action.id).map((c) => c.id);
      return {
        ...state,
        selection: action.additive ? [...new Set([...state.selection, ...ids])] : ids,
        selectedJunction: null,
        junctionPopup: null,
      };
    }
    case 'CLEAR_SELECTION':
      return { ...state, selection: [], selectedJunction: null, junctionPopup: null };
    case 'SEEK':
      return { ...state, playhead: clamp(action.time, 0, end) };
    case 'PLAY':
      return end
        ? {
            ...state,
            playing: !state.playing,
            playhead: state.playhead >= end ? 0 : state.playhead,
          }
        : state;
    case 'STOP':
      return { ...state, playing: false, playhead: 0 };
    case 'TICK': {
      if (!state.playing || !end) return state;
      const next = state.playhead + clamp(action.delta, 0, 5);
      return {
        ...state,
        playhead: next >= end && state.loop ? next % end : Math.min(next, end),
        playing: next < end || state.loop,
      };
    }
    case 'ZOOM':
      return { ...state, zoom: clamp(action.value, 0.5, 8) };
    case 'OPTION':
      return { ...state, [action.key]: action.value };
    case 'LEFT_PANEL':
      return { ...state, leftPanel: action.panel };
    case 'RIGHT_PANEL':
      return { ...state, rightPanel: action.panel };
    case 'UNDO':
    case 'REDO': {
      const backwards = action.type === 'UNDO';
      const source = backwards ? state.past : state.future;
      const entry = source.at(-1);
      if (!entry) return state;
      const current = {
        document: state.document,
        selection: state.selection,
        selectedJunction: state.selectedJunction,
      };
      return {
        ...state,
        ...entry,
        past: backwards ? state.past.slice(0, -1) : [...state.past, current],
        future: backwards ? [...state.future, current] : state.future.slice(0, -1),
        playhead: Math.min(state.playhead, timelineEnd(entry.document)),
        crossfade: entry.document.junctions.some((j) => j.kind === 'crossfade'),
        junctionPopup: entry.document.junctions.some((j) => j.id === state.junctionPopup)
          ? state.junctionPopup
          : null,
      };
    }
    case 'JUNCTION_CREATE': {
      const pairs = junctionPairs(state, action.outgoing);
      const requested = action.duration ?? 0.8;
      if (!pairs.length || !Number.isFinite(requested) || requested <= 0) return state;
      const duration = Math.max(
        FRAME,
        Math.min(frame(requested), ...pairs.map((p) => p.maximumEnd - p.incoming.start)),
      );
      const linkedGroup = `junction-${state.nextId}`;
      const additions: EditorJunction[] = pairs.map((pair) => ({
        id: `${linkedGroup}-${pair.outgoing.id}`,
        outgoing: pair.outgoing.id,
        incoming: pair.incoming.id,
        trackId: pair.outgoing.trackId,
        linkedGroup,
        kind: 'crossfade',
        start: pair.incoming.start,
        end: pair.incoming.start + duration,
        cut: frame(pair.incoming.start + duration / 2),
        curve: 'linear',
        bias: 0,
        audioLaw: 'equal-gain',
      }));
      const document: EditorDocument = {
        ...state.document,
        clips: state.document.clips.map((clip) => {
          const junction = additions.find((j) => j.outgoing === clip.id);
          return junction ? { ...clip, duration: junction.end - clip.start } : clip;
        }),
        junctions: [...state.document.junctions, ...additions],
      };
      return {
        ...commit(state, document, [], additions.find((j) => j.outgoing === action.outgoing)!.id),
        nextId: state.nextId + 1,
      };
    }
    case 'JUNCTION_SELECT':
      return state.document.junctions.some((j) => j.id === action.id)
        ? {
            ...state,
            selectedJunction: action.id,
            selection: [],
            junctionPopup: action.open ? action.id : null,
          }
        : state;
    case 'JUNCTION_CLOSE':
      return { ...state, junctionPopup: null };
    case 'JUNCTION_TIME': {
      if (!Number.isFinite(action.value)) return state;
      const junctions = linkedJunctions(state, action.id);
      const selected = junctions.find((j) => j.id === action.id);
      if (!selected || !junctionsUnlocked(state, junctions)) return state;
      if (action.field === 'cut') {
        const delta = clamp(
          frame(action.value) - selected.cut,
          Math.max(...junctions.map((j) => j.start - j.cut)),
          Math.min(...junctions.map((j) => j.end - j.cut)),
        );
        return commit(state, {
          ...state.document,
          junctions: state.document.junctions.map((j) =>
            junctions.includes(j) ? { ...j, cut: j.cut + delta } : j,
          ),
        });
      }
      const start = action.field === 'start';
      const value = action.field === 'duration' ? selected.start + action.value : action.value;
      const bounds = junctions.map((j) => {
        const outgoing = state.document.clips.find((c) => c.id === j.outgoing)!;
        const incoming = state.document.clips.find((c) => c.id === j.incoming)!;
        return start
          ? {
              minimum: Math.max(-incoming.sourceIn, outgoing.start + FRAME - j.start),
              maximum: j.end - j.start - FRAME,
            }
          : {
              minimum: j.start + FRAME - j.end,
              maximum: Math.min(
                outgoing.sourceDuration - outgoing.sourceIn - outgoing.duration,
                incoming.start + incoming.duration - FRAME - j.end,
              ),
            };
      });
      const delta = clamp(
        frame(value) - (start ? selected.start : selected.end),
        Math.max(...bounds.map((b) => b.minimum)),
        Math.min(...bounds.map((b) => b.maximum)),
      );
      return commit(state, {
        ...state.document,
        clips: state.document.clips.map((clip) => {
          const junction = junctions.find((j) => (start ? j.incoming : j.outgoing) === clip.id);
          return !junction
            ? clip
            : start
              ? {
                  ...clip,
                  start: clip.start + delta,
                  sourceIn: clip.sourceIn + delta,
                  duration: clip.duration - delta,
                }
              : { ...clip, duration: clip.duration + delta };
        }),
      });
    }
    case 'JUNCTION_CURVE': {
      const junction = state.document.junctions.find((j) => j.id === action.id);
      if (
        !junction ||
        !junctionsUnlocked(state, [junction]) ||
        !['linear', 'smooth', 'bias'].includes(action.curve) ||
        (action.bias !== undefined && !Number.isFinite(action.bias))
      )
        return state;
      return commit(state, {
        ...state.document,
        junctions: state.document.junctions.map((j) =>
          j.id === action.id
            ? { ...j, curve: action.curve, bias: clamp(action.bias ?? j.bias, -1, 1) }
            : j,
        ),
      });
    }
    case 'JUNCTION_AUDIO_LAW': {
      const junction = state.document.junctions.find((j) => j.id === action.id);
      if (
        !junction ||
        !junctionsUnlocked(state, [junction]) ||
        state.document.tracks.find((t) => t.id === junction.trackId)?.kind !== 'audio'
      )
        return state;
      return commit(state, {
        ...state.document,
        junctions: state.document.junctions.map((j) =>
          j.id === action.id ? { ...j, audioLaw: action.value } : j,
        ),
      });
    }
    case 'JUNCTION_CONVERT': {
      const junctions = linkedJunctions(state, action.id);
      if (!junctionsUnlocked(state, junctions)) return state;
      const next = commit(state, {
        ...state.document,
        junctions: state.document.junctions.map((j) =>
          junctions.includes(j) ? { ...j, kind: 'hard-cut' } : j,
        ),
      });
      return { ...next, junctionPopup: null };
    }
    case 'JUNCTION_REMOVE_OVERLAP': {
      const junctions = linkedJunctions(state, action.id);
      if (!junctionsUnlocked(state, junctions)) return state;
      return commit(state, {
        ...state.document,
        clips: state.document.clips.map((clip) => {
          const outgoing = junctions.find((j) => j.outgoing === clip.id);
          const incoming = junctions.find((j) => j.incoming === clip.id);
          return outgoing
            ? { ...clip, duration: outgoing.cut - clip.start }
            : incoming
              ? {
                  ...clip,
                  start: incoming.cut,
                  sourceIn: clip.sourceIn + incoming.cut - clip.start,
                  duration: clip.start + clip.duration - incoming.cut,
                }
              : clip;
        }),
        junctions: state.document.junctions.filter((j) => !junctions.includes(j)),
      });
    }
    case 'MOVE': {
      if (!Number.isFinite(action.start)) return state;
      const clips = affected(state, action.id),
        clip = clips.find((c) => c.id === action.id);
      if (!clip || !unlocked(state, clips)) return state;
      const target = state.document.tracks.find((t) => t.id === action.trackId);
      const original = state.document.tracks.find((t) => t.id === clip.trackId);
      if (target && (target.locked || target.kind !== original?.kind)) return state;
      const delta = Math.max(
        -Math.min(...clips.map((c) => c.start)),
        frame(action.start) - clip.start,
      );
      return commit(state, {
        ...state.document,
        clips: state.document.clips.map((c) =>
          clips.includes(c)
            ? {
                ...c,
                start: c.start + delta,
                trackId: c.id === clip.id && target ? target.id : c.trackId,
              }
            : c,
        ),
      });
    }
    case 'TRIM': {
      if (!Number.isFinite(action.time)) return state;
      const clips = affected(state, action.id),
        clip = clips.find((c) => c.id === action.id);
      if (!clip || !unlocked(state, clips)) return state;
      const start = action.edge === 'start';
      const min = start
        ? Math.max(...clips.map((c) => Math.max(-c.sourceIn, -c.start)))
        : Math.max(...clips.map((c) => FRAME - c.duration));
      const max = start
        ? Math.min(...clips.map((c) => c.duration - FRAME))
        : Math.min(...clips.map((c) => c.sourceDuration - c.sourceIn - c.duration));
      const delta = clamp(
        frame(action.time) - (start ? clip.start : clip.start + clip.duration),
        min,
        max,
      );
      return commit(state, {
        ...state.document,
        clips: state.document.clips.map((c) =>
          !clips.includes(c)
            ? c
            : start
              ? {
                  ...c,
                  start: c.start + delta,
                  sourceIn: c.sourceIn + delta,
                  duration: c.duration - delta,
                }
              : { ...c, duration: c.duration + delta },
        ),
      });
    }
    case 'SPLIT': {
      const clips = state.document.clips.filter(
        (c) =>
          state.selection.includes(c.id) &&
          state.playhead - c.start >= FRAME &&
          c.start + c.duration - state.playhead >= FRAME,
      );
      if (!unlocked(state, clips)) return state;
      const position = frame(state.playhead),
        suffix = state.nextId;
      const next = state.document.clips.flatMap((c) => {
        if (!clips.includes(c)) return [c];
        const duration = position - c.start;
        return [
          { ...c, duration },
          {
            ...c,
            id: `${c.id}-split-${suffix}`,
            linkedGroup: `${c.linkedGroup}-split-${suffix}`,
            start: position,
            duration: c.duration - duration,
            sourceIn: c.sourceIn + duration,
          },
        ];
      });
      return {
        ...commit(
          state,
          { ...state.document, clips: next },
          clips.map((c) => `${c.id}-split-${suffix}`),
        ),
        nextId: suffix + 1,
      };
    }
    case 'DELETE': {
      if (state.selectedJunction)
        return editorReducer(state, { type: 'JUNCTION_CONVERT', id: state.selectedJunction });
      const clips = state.document.clips.filter((c) => state.selection.includes(c.id));
      if (!unlocked(state, clips)) return state;
      const first = Math.min(...clips.map((c) => c.start)),
        last = Math.max(...clips.map((c) => c.start + c.duration));
      const ripple = action.ripple ?? state.ripple;
      const remaining = state.document.clips
        .filter((c) => !clips.includes(c))
        .map((c) => (ripple && c.start >= last ? { ...c, start: c.start - (last - first) } : c));
      return commit(state, { ...state.document, clips: remaining }, []);
    }
    case 'CLIP_PROPERTY': {
      const clips =
        action.field === 'gain' && state.selection.includes(action.id)
          ? state.document.clips.filter(
              (c) =>
                state.selection.includes(c.id) &&
                state.document.tracks.find((t) => t.id === c.trackId)?.kind === 'audio',
            )
          : state.document.clips.filter((c) => c.id === action.id);
      if (!unlocked(state, clips) || !Number.isFinite(action.value)) return state;
      const limits = {
        gain: [-60, 24],
        opacity: [0, 100],
        scale: [1, 400],
        rotation: [-360, 360],
        x: [-1920, 1920],
        y: [-1080, 1080],
      };
      const [min, max] = limits[action.field];
      return commit(state, {
        ...state.document,
        clips: state.document.clips.map((c) =>
          clips.includes(c) ? { ...c, [action.field]: clamp(action.value, min, max) } : c,
        ),
      });
    }
    case 'TRACK_ADD': {
      const index = state.document.tracks.filter((t) => t.kind === action.kind).length + 1;
      return {
        ...commit(state, {
          ...state.document,
          tracks: [
            ...state.document.tracks,
            {
              id: `track-${state.nextId}`,
              kind: action.kind,
              name: `${action.kind === 'video' ? 'V' : 'A'}${index}`,
              muted: false,
              solo: false,
              locked: false,
            },
          ],
        }),
        nextId: state.nextId + 1,
      };
    }
    case 'TRACK_TOGGLE':
      return commit(state, {
        ...state.document,
        tracks: state.document.tracks.map((t) =>
          t.id === action.id ? { ...t, [action.field]: !t[action.field] } : t,
        ),
      });
    case 'TRACK_REORDER': {
      const tracks = [...state.document.tracks],
        index = tracks.findIndex((t) => t.id === action.id),
        next = index + action.direction;
      if (index < 0 || next < 0 || next >= tracks.length) return state;
      [tracks[index], tracks[next]] = [tracks[next], tracks[index]];
      return commit(state, { ...state.document, tracks });
    }
    case 'EXPORT_OPTION':
      return state.exportJob.status === 'running'
        ? state
        : { ...state, exportOptions: { ...state.exportOptions, [action.key]: action.value } };
    case 'EXPORT_START':
      return !end ||
        state.document.clips.some((c) => c.missing) ||
        !state.exportOptions.filename.trim() ||
        (state.exportOptions.range === 'selected' && !state.selection.length)
        ? state
        : { ...state, exportJob: { status: 'running', progress: 0 }, playing: false };
    case 'EXPORT_TICK': {
      if (state.exportJob.status !== 'running') return state;
      const progress = clamp(state.exportJob.progress + action.delta, 0, 100);
      return {
        ...state,
        exportJob: { progress, status: progress === 100 ? 'complete' : 'running' },
      };
    }
    case 'EXPORT_CANCEL':
      return state.exportJob.status === 'running'
        ? { ...state, exportJob: { ...state.exportJob, status: 'cancelled' } }
        : state;
    case 'RELINK': {
      const selectedSource = state.document.clips.find((clip) =>
        state.selection.includes(clip.id),
      )?.sourceId;
      const source = action.sourceId
        ? state.document.sources.find((item) => item.id === action.sourceId)
        : state.document.sources.find((item) => !item.available) ||
          state.document.sources.find((item) => item.id === selectedSource);
      return source
        ? { ...state, sourceReplacement: replacementDraft(source), playing: false }
        : state;
    }
    case 'REPLACEMENT_CANCEL':
      return { ...state, sourceReplacement: null };
    case 'REPLACEMENT_CHOOSE': {
      const source = state.document.sources.find(
        (item) => item.id === state.sourceReplacement?.sourceId,
      );
      return source && ['recovered', 'changed', 'short'].includes(action.candidate)
        ? { ...state, sourceReplacement: replacementDraft(source, action.candidate) }
        : state;
    }
    case 'REPLACEMENT_ADOPT':
      return state.sourceReplacement
        ? {
            ...state,
            sourceReplacement: { ...state.sourceReplacement, adoptChangedBytes: action.value },
          }
        : state;
    case 'REPLACEMENT_STREAM': {
      const review = sourceReplacementReview(state);
      const draft = state.sourceReplacement;
      if (!draft || !review?.candidate.audioStreams.some((stream) => stream.id === action.id))
        return state;
      return {
        ...state,
        sourceReplacement: {
          ...draft,
          selectedStreams: action.selected
            ? [...new Set([...draft.selectedStreams, action.id])]
            : draft.selectedStreams.filter((id) => id !== action.id),
          overlapConfirmed: false,
        },
      };
    }
    case 'REPLACEMENT_OVERLAP':
      return state.sourceReplacement
        ? {
            ...state,
            sourceReplacement: { ...state.sourceReplacement, overlapConfirmed: action.value },
          }
        : state;
    case 'REPLACEMENT_REVIEW':
      return state.sourceReplacement
        ? {
            ...state,
            sourceReplacement: {
              ...state.sourceReplacement,
              reviewRevision: state.sourceReplacement.reviewRevision + 1,
            },
          }
        : state;
    case 'REPLACEMENT_APPLY': {
      const review = sourceReplacementReview(state);
      if (!review?.canApply || !state.sourceReplacement) return state;
      const next = commit(state, {
        ...state.document,
        sources: state.document.sources.map((source) =>
          source.id === review.source.id
            ? {
                ...source,
                path: review.candidate.path,
                fingerprint: review.candidate.fingerprint,
                duration: review.candidate.duration,
                audioStreams: review.candidate.audioStreams,
                selectedStreams: review.selectedStreams,
                available: true,
                overlapConfirmed:
                  review.overlapRequired && state.sourceReplacement!.overlapConfirmed,
              }
            : source,
        ),
        clips: state.document.clips.map((clip) =>
          clip.sourceId === review.source.id
            ? { ...clip, missing: false, sourceDuration: review.candidate.duration }
            : clip,
        ),
      });
      return { ...next, sourceReplacement: null };
    }
    case 'ADD_MEDIA': {
      const source = action.sourceId
        ? state.document.sources.find((item) => item.id === action.sourceId)
        : state.document.sources.find((item) => item.name === action.name) ||
          state.document.sources[0];
      if (!source?.available) return state;
      const video = state.document.tracks.find((t) => t.kind === 'video' && !t.locked);
      const audio = state.document.tracks
        .filter((t) => t.kind === 'audio' && !t.locked)
        .slice(0, source.selectedStreams.length);
      if ((source.kind === 'video' && !video) || (source.kind === 'audio' && !audio.length))
        return state;
      const group = `media-${state.nextId}`;
      const additions = [...(source.kind === 'video' && video ? [video] : []), ...audio].map(
        (t) => ({
          id: `${group}-${t.id}`,
          sourceId: source.id,
          trackId: t.id,
          name: source.name,
          start: end,
          duration: Math.min(38, source.duration),
          sourceIn: 0,
          sourceDuration: source.duration,
          linkedGroup: group,
          missing: false,
          gain: 0,
          opacity: 100,
          scale: 100,
          rotation: 0,
          x: 0,
          y: 0,
          seed: state.nextId,
        }),
      );
      return {
        ...commit(
          state,
          { ...state.document, clips: [...state.document.clips, ...additions] },
          additions.map((c) => c.id),
        ),
        nextId: state.nextId + 1,
      };
    }
  }
}
