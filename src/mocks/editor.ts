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
  reviewedDocument?: string;
}
export type SourceReplacementIssue =
  'identity' | 'duration' | 'audio' | 'overlap' | 'locked' | 'stale';
export interface EditorTrack {
  id: string;
  name: string;
  kind: TrackKind;
  muted: boolean;
  solo: boolean;
  locked: boolean;
  gain?: number;
  collapsed?: boolean;
}
export type VideoProperty = 'opacity' | 'scale' | 'rotation' | 'x' | 'y';
export interface EditorKeyframe {
  /** Seconds in source media, preserved through clip movement and trimming. */
  time: number;
  value: number;
  interpolation: 'linear' | 'smooth' | 'hold';
}
export interface EditorSourceChoice {
  sourceId: string;
  selectedStreams: string[];
  overlapConfirmed: boolean;
}
export type EditorProjectAction = 'new' | 'open' | 'recover';
export type EditorProjectError =
  'write-failed' | 'conflict' | 'occupied' | 'unsupported' | 'damaged' | 'changed';
export interface EditorProjectSnapshot {
  id: string;
  name: string;
  document: EditorDocument;
  crossfade?: boolean;
  status?: 'ready' | 'unsupported' | 'damaged';
}
export interface EditorProjectOperation {
  id: number;
  kind: 'save' | 'open' | 'recover';
  name: string;
  document: EditorDocument;
  crossfade: boolean;
  reviewedDocument: string;
  reviewedRevision: number;
  result: 'success' | EditorProjectError;
}
export interface EditorProject {
  name: string;
  savedDocument: string;
  dialog: 'none' | 'menu' | 'open' | 'save' | 'discard' | 'recovery' | 'error';
  pendingAction: EditorProjectAction | null;
  pendingProjectId: string | null;
  savedProjects: EditorProjectSnapshot[];
  recovery: EditorDocument | null;
  message: string;
  path?: string | null;
  operation?: EditorProjectOperation | null;
  nextOperationId?: number;
  saveOutcome?: 'success' | 'write-failed' | 'conflict';
  errorKind?: EditorProjectError;
  reviewedDocument?: string;
  reviewedRevision?: number;
  recovered?: boolean;
  recoveryCrossfade?: boolean;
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
  keyframes?: Partial<Record<VideoProperty, EditorKeyframe[]>>;
  gainPoints?: EditorKeyframe[];
  gainRanges?: { start: number; end: number; ramp: number; value: number }[];
  fadeIn?: number;
  fadeOut?: number;
  fadeCurve?: 'linear' | 'smooth';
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
  development: boolean;
  authoredRevision?: number;
  projectSettingsRevision?: number;
  document: EditorDocument;
  selection: string[];
  selectedJunction: string | null;
  junctionPopup: string | null;
  sourceReplacement: EditorSourceReplacement | null;
  sourceChoice: EditorSourceChoice | null;
  project: EditorProject;
  trackDelete?: { id: string; reviewedDocument: string; reviewedRevision: number } | null;
  mediaTab: 'project' | 'folders' | 'recordings';
  folderAdded: boolean;
  folderExpanded: boolean;
  pendingImports: string[];
  autoKey: boolean;
  animationExpanded: boolean;
  timeRange: { start: number; end: number } | null;
  rangeTracks: string[];
  selectedGap: { start: number; end: number; trackId: string } | null;
  previewStatus: 'ready' | 'opening' | 'buffering' | 'degraded' | 'failed';
  panelsPinned: boolean;
  volumePopup: boolean;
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
  exportJob: {
    status: 'idle' | 'review' | 'running' | 'complete' | 'cancelled' | 'failed';
    progress: number;
    document?: EditorDocument;
    error?: string;
  };
}
export type EditorAction =
  | { type: 'LOAD'; scenario: string; development?: boolean }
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
  | { type: 'TRACK_GAIN'; id: string; value: number }
  | { type: 'TRACK_COLLAPSE'; id: string }
  | { type: 'TRACK_DELETE_REQUEST'; id: string }
  | { type: 'TRACK_DELETE_CONFIRM' }
  | { type: 'TRACK_DELETE_CANCEL' }
  | { type: 'AUTO_KEY'; value: boolean }
  | { type: 'ANIMATION_EXPANDED'; value: boolean }
  | { type: 'KEYFRAME_TOGGLE'; id: string; field: VideoProperty }
  | { type: 'KEYFRAME_SET'; id: string; field: VideoProperty; time: number; value: number }
  | {
      type: 'KEYFRAME_INTERPOLATION';
      id: string;
      field: VideoProperty;
      value: EditorKeyframe['interpolation'];
    }
  | { type: 'GAIN_POINT_SET'; id: string; time: number; value: number; previousTime?: number }
  | { type: 'GAIN_POINT_REMOVE'; id: string; time: number }
  | { type: 'CLIP_FADE'; id: string; field: 'fadeIn' | 'fadeOut'; value: number }
  | { type: 'CLIP_FADE_CURVE'; id: string; value: 'linear' | 'smooth' }
  | { type: 'TIME_RANGE'; edge: 'start' | 'end'; value: number }
  | { type: 'TIME_RANGE_CLEAR' }
  | { type: 'RANGE_TRACK'; id: string; included: boolean }
  | { type: 'RANGE_GAIN'; value: number }
  | { type: 'RANGE_REMOVE' }
  | { type: 'GAP_SELECT'; start: number; end: number; trackId: string }
  | { type: 'GAP_CLOSE' }
  | { type: 'PREVIEW_RETRY' }
  | { type: 'VOLUME_POPUP'; open: boolean }
  | { type: 'MEDIA_TAB'; tab: EditorState['mediaTab'] }
  | { type: 'FOLDER_ADD' }
  | { type: 'FOLDER_REMOVE' }
  | { type: 'FOLDER_EXPAND' }
  | { type: 'IMPORT_FIXTURE'; fixture: 'intro' | 'commentary' }
  | { type: 'IMPORT_CANCEL' }
  | { type: 'PLACE_IMPORTED' }
  | { type: 'SOURCE_CHOICE_OPEN'; sourceId: string }
  | { type: 'SOURCE_CHOICE_STREAM'; id: string; selected: boolean }
  | { type: 'SOURCE_CHOICE_OVERLAP'; value: boolean }
  | { type: 'SOURCE_CHOICE_APPLY' }
  | { type: 'SOURCE_CHOICE_CANCEL' }
  | { type: 'PROJECT_DIALOG'; dialog: EditorProject['dialog'] }
  | { type: 'PROJECT_REQUEST'; action: EditorProjectAction }
  | { type: 'PROJECT_SAVE'; name: string; saveAs?: boolean }
  | { type: 'PROJECT_OPERATION_COMPLETE'; id: number }
  | { type: 'PROJECT_DISCARD' }
  | { type: 'PROJECT_CANCEL' }
  | { type: 'PROJECT_OPEN_SAVED'; id: string }
  | { type: 'EXPORT_REVIEW' }
  | { type: 'EXPORT_RESET' }
  | { type: 'EXPORT_FAIL'; message: string }
  | { type: 'OPTION'; key: 'snapping' | 'ripple' | 'linked' | 'loop' | 'crossfade'; value: boolean }
  | { type: 'LEFT_PANEL'; panel: EditorState['leftPanel'] }
  | { type: 'RIGHT_PANEL'; panel: EditorState['rightPanel'] }
  | { type: 'EXPORT_OPTION'; key: keyof ExportOptions; value: string }
  | { type: 'EXPORT_START' }
  | { type: 'EXPORT_CANCEL' }
  | { type: 'EXPORT_TICK'; delta: number }
  | { type: 'ADD_MEDIA'; name?: string; sourceId?: string; at?: number }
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
  if (state.development) {
    if (
      affectedClips.some(
        (clip) => state.document.tracks.find((track) => track.id === clip.trackId)?.locked,
      )
    )
      reasons.push('locked');
    if (
      draft.reviewedDocument !== editorDocumentIdentity(state.document) ||
      draft.reviewRevision !== state.authoredRevision
    )
      reasons.push('stale');
  }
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

/** Document identity excludes monitoring-only solo, just like the native export. */
export function editorDocumentIdentity(document: EditorDocument): string {
  return JSON.stringify({
    ...document,
    tracks: document.tracks.map((track) => ({ ...track, solo: false, collapsed: false })),
  });
}
export function editorProjectDirty(state: EditorState): boolean {
  return (
    Boolean(state.development && state.project.recovered) ||
    editorProjectIdentity(state) !== state.project.savedDocument
  );
}
export function editorProjectIdentity(
  state: Pick<EditorState, 'development' | 'document' | 'crossfade'>,
): string {
  const document = editorDocumentIdentity(state.document);
  return state.development
    ? JSON.stringify({ document, autoCrossfade: state.crossfade })
    : document;
}
function projectReviewRevision(state: EditorState): number {
  // Session preferences affect project replacement consent, not workspace-only reviews.
  return (state.authoredRevision ?? 0) + (state.projectSettingsRevision ?? 0);
}
export function sourceChoiceReview(state: EditorState) {
  const choice = state.sourceChoice;
  const source = state.document.sources.find((item) => item.id === choice?.sourceId);
  if (!choice || !source) return null;
  const selected = choice.selectedStreams.filter((id) =>
    source.audioStreams.some((stream) => stream.id === id),
  );
  const overlapRequired = source.audioStreams.some(
    (stream) =>
      selected.includes(stream.id) && stream.overlapsWith.some((id) => selected.includes(id)),
  );
  return {
    source,
    selected,
    overlapRequired,
    canApply:
      source.available && selected.length > 0 && (!overlapRequired || choice.overlapConfirmed),
  };
}
export function evaluateEditorKeys(
  keys: EditorKeyframe[] | undefined,
  time: number,
  fallback: number,
): number {
  if (!keys?.length) return fallback;
  const sorted = [...keys].sort((a, b) => a.time - b.time);
  const right = sorted.find((key) => key.time >= time);
  if (!right) return sorted[sorted.length - 1].value;
  const left = sorted[sorted.indexOf(right) - 1];
  if (!left || left.time === right.time || right.time === time) return right.value;
  const phase = clamp((time - left.time) / (right.time - left.time), 0, 1);
  const progress =
    left.interpolation === 'hold'
      ? 0
      : left.interpolation === 'smooth'
        ? phase * phase * (3 - 2 * phase)
        : phase;
  return left.value + (right.value - left.value) * progress;
}
export function editorClipValue(clip: EditorClip, field: VideoProperty, playhead: number): number {
  return evaluateEditorKeys(
    clip.keyframes?.[field],
    clip.sourceIn + playhead - clip.start,
    clip[field],
  );
}
export function editorGainAt(clip: EditorClip, playhead: number): number {
  const time = clip.sourceIn + playhead - clip.start;
  const adjustment = (clip.gainRanges || []).reduce((gain, range) => {
    if (time <= range.start || time >= range.end) return gain;
    const weight = Math.min(1, (time - range.start) / range.ramp, (range.end - time) / range.ramp);
    return gain + range.value * weight;
  }, 0);
  return clip.gain + evaluateEditorKeys(clip.gainPoints, time, 0) + adjustment;
}
export function editorExportRange(state: EditorState): { start: number; end: number } | null {
  const clips =
    state.exportOptions.range === 'selected'
      ? state.document.clips.filter((clip) => state.selection.includes(clip.id))
      : state.document.clips;
  if (state.exportOptions.range === 'time' || state.exportOptions.range === 'result')
    return state.timeRange && state.timeRange.end > state.timeRange.start ? state.timeRange : null;
  if (!clips.length) return null;
  return {
    start:
      state.exportOptions.range === 'entire' ? 0 : Math.min(...clips.map((clip) => clip.start)),
    end: Math.max(...clips.map((clip) => clip.start + clip.duration)),
  };
}
export function editorOriginalStreamsReason(state: EditorState): string | null {
  if (
    state.document.sources.filter((source) =>
      state.document.clips.some((clip) => clip.sourceId === source.id),
    ).length !== 1
  )
    return 'Original streams require clips from a single source.';
  if (
    state.document.tracks.some(
      (track) => track.kind === 'audio' && (track.muted || (track.gain ?? 0) !== 0),
    ) ||
    state.document.clips.some(
      (clip) =>
        clip.gain !== 0 ||
        clip.gainPoints?.length ||
        clip.gainRanges?.length ||
        clip.fadeIn ||
        clip.fadeOut,
    ) ||
    state.document.junctions.length
  )
    return 'This edit changes audio. Use the finished stereo mix to retain those changes.';
  return null;
}

export function createEditorState(scenario = 'edit-default', development = false): EditorState {
  const requestedScenario = scenario;
  if (development) {
    if (scenario === 'v012-project-missing') scenario = 'edit-missing-media';
    else if (scenario === 'v012-multitrack') scenario = 'edit-multitrack';
    else if (scenario.startsWith('v012-project-')) scenario = 'edit-default';
  }
  const sources = [
    fixtureSource('ridge', 'Ridge Run.mkv', 'video', 180),
    fixtureSource('summit', 'Summit Loop.mkv', 'video', 180),
  ];
  const tracks: EditorTrack[] = [
    {
      id: 'track-video',
      name: 'V1',
      kind: 'video',
      muted: false,
      solo: false,
      locked: false,
      gain: 0,
    },
    {
      id: 'track-audio',
      name: 'A1 Game',
      kind: 'audio',
      muted: false,
      solo: false,
      locked: false,
      gain: 0,
    },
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
    development,
    document: { sources, tracks, clips, junctions: [] },
    selection: [],
    selectedJunction: null,
    junctionPopup: null,
    sourceReplacement: null,
    sourceChoice: null,
    project: {
      name: 'Ridge Run.exoproj',
      savedDocument: '',
      dialog: 'none',
      pendingAction: null,
      pendingProjectId: null,
      savedProjects: [],
      recovery: null,
      message: '',
    },
    mediaTab: 'project',
    folderAdded: false,
    folderExpanded: false,
    pendingImports: [],
    autoKey: false,
    animationExpanded: false,
    timeRange: null,
    rangeTracks: tracks.map((track) => track.id),
    selectedGap: null,
    previewStatus: 'ready',
    panelsPinned: false,
    volumePopup: false,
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
    case 'edit-media-panel':
      state.leftPanel = 'media';
      break;
    case 'edit-mix':
      state.rightPanel = 'mix';
      break;
    case 'edit-export':
      state.rightPanel = 'export';
      break;
    case 'edit-export-review':
    case 'source-supported-open-export-review':
      state.rightPanel = 'export';
      state.exportJob = { status: 'review', progress: 0, document: state.document };
      break;
    case 'edit-export-running':
    case 'source-supported-open-export-running':
      state.rightPanel = 'export';
      state.exportJob = { status: 'running', progress: 38 };
      break;
    case 'edit-export-complete':
    case 'edit-export-done':
    case 'source-supported-open-export-done':
      state.rightPanel = 'export';
      state.exportJob = { status: 'complete', progress: 100 };
      break;
    case 'edit-export-failed':
    case 'source-supported-open-export-failed':
      state.rightPanel = 'export';
      state.exportJob = {
        status: 'failed',
        progress: 38,
        error: 'The destination folder is not writable. Choose another folder or try again.',
      };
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
    case 'edit-transition-selected':
    case 'edit-hard-cut-selected': {
      const seeded = editorReducer(state, {
        type: 'JUNCTION_CREATE',
        outgoing: 'video-2',
        duration: 0.8,
      });
      const transitioned =
        scenario === 'edit-hard-cut-selected'
          ? editorReducer(seeded, { type: 'JUNCTION_CONVERT', id: seeded.selectedJunction! })
          : seeded;
      return {
        ...transitioned,
        project: { ...state.project, savedDocument: editorDocumentIdentity(transitioned.document) },
        past: [],
        future: [],
        rightPanel: scenario !== 'edit-crossfade-popup' ? 'details' : 'none',
        junctionPopup: scenario === 'edit-crossfade-popup' ? seeded.selectedJunction : null,
      };
    }
    case 'edit-project-menu':
      state.project.dialog = 'menu';
      break;
    case 'edit-project-discard':
      state.project.dialog = 'discard';
      state.project.pendingAction = 'new';
      break;
    case 'edit-project-recovery':
      state.project.dialog = 'recovery';
      state.project.recovery = structuredClone(state.document);
      break;
    case 'edit-project-error':
      state.project.dialog = 'error';
      state.project.message = 'This fixture represents a project that could not be opened.';
      break;
    case 'edit-folders-empty':
    case 'edit-folders-expanded':
      state.leftPanel = 'media';
      state.mediaTab = 'folders';
      state.folderAdded = scenario === 'edit-folders-expanded';
      state.folderExpanded = state.folderAdded;
      break;
    case 'edit-recordings':
      state.leftPanel = 'media';
      state.mediaTab = 'recordings';
      break;
    case 'edit-media-empty':
      state.leftPanel = 'media';
      state.document.sources = [];
      state.document.clips = [];
      state.playhead = 0;
      break;
    case 'edit-long-filename':
      state.leftPanel = 'media';
      state.document.sources[0].name =
        'Ridge Run — final practice session with commentary and multiple audio streams.mkv';
      state.document.clips
        .filter((clip) => clip.sourceId === 'source-ridge')
        .forEach((clip) => {
          clip.name = state.document.sources[0].name;
        });
      break;
    case 'edit-panels-pinned':
      state.leftPanel = 'media';
      state.rightPanel = 'details';
      state.selection = ['video-2'];
      state.panelsPinned = true;
      break;
    case 'edit-volume-popup':
      state.volumePopup = true;
      break;
    case 'source-supported-mix-default':
    case 'source-supported-mix-monitoring':
      state.rightPanel = 'mix';
      state.document.tracks[1].gain = -6;
      state.document.tracks[1].solo = scenario === 'source-supported-mix-monitoring';
      break;
    case 'edit-source-audio-choice':
    case 'edit-monitoring': {
      const source = fixtureSource('commentary', 'Commentary.mkv', 'audio', 2);
      source.selectedStreams =
        scenario === 'edit-source-audio-choice' ? [] : ['game', 'microphone'];
      source.audioStreams = source.audioStreams.map((stream) => ({
        ...stream,
        overlapsWith: source.audioStreams
          .filter((other) => other.id !== stream.id)
          .map((other) => other.id),
      }));
      state.document.sources = [source];
      state.document.tracks.push({
        id: 'track-mic',
        name: 'A2 Microphone',
        kind: 'audio',
        muted: false,
        solo: false,
        locked: false,
        gain: 0,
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
      if (scenario === 'edit-source-audio-choice')
        state.sourceChoice = { sourceId: source.id, selectedStreams: [], overlapConfirmed: false };
      break;
    }
    case 'edit-video-automation': {
      state.linked = false;
      state.selection = ['video-2'];
      state.rightPanel = 'details';
      state.autoKey = true;
      state.animationExpanded = true;
      const clip = state.document.clips.find((item) => item.id === 'video-2')!;
      clip.keyframes = {
        x: [
          { time: 38, value: 0, interpolation: 'smooth' },
          { time: 60, value: 192, interpolation: 'smooth' },
        ],
        scale: [
          { time: 38, value: 100, interpolation: 'smooth' },
          { time: 60, value: 65, interpolation: 'smooth' },
        ],
        rotation: [
          { time: 38, value: 0, interpolation: 'linear' },
          { time: 60, value: 15, interpolation: 'linear' },
        ],
      };
      break;
    }
    case 'edit-audio-selected':
    case 'edit-audio-envelope':
      state.linked = false;
      state.selection = ['audio-2'];
      state.rightPanel = 'details';
      if (scenario === 'edit-audio-envelope')
        state.document.clips.find((clip) => clip.id === 'audio-2')!.gainPoints = [
          { time: 38, value: 0, interpolation: 'linear' },
          { time: 50, value: -12, interpolation: 'linear' },
          { time: 72, value: 0, interpolation: 'linear' },
        ];
      break;
    case 'edit-multiselection':
      state.selection = ['video-1', 'audio-1', 'video-2', 'audio-2'];
      state.rightPanel = 'details';
      break;
    case 'edit-range':
    case 'edit-loop':
      state.timeRange = { start: 38, end: 60 };
      state.rightPanel = scenario === 'edit-range' ? 'details' : 'none';
      state.loop = scenario === 'edit-loop';
      break;
    case 'edit-clip-fades':
      state.linked = false;
      state.selection = ['audio-2'];
      state.rightPanel = 'details';
      state.document.clips.find((clip) => clip.id === 'audio-2')!.fadeIn = 4;
      state.document.clips.find((clip) => clip.id === 'audio-2')!.fadeOut = 6;
      break;
    case 'edit-gap':
    case 'edit-gap-selected':
      state.document.clips
        .filter((clip) => clip.start >= 38)
        .forEach((clip) => {
          clip.start += 8;
        });
      state.playhead = 42.5;
      if (scenario === 'edit-gap-selected') {
        state.selectedGap = { start: 38, end: 46, trackId: 'track-video' };
        state.rightPanel = 'details';
      }
      break;
    case 'edit-tracks-collapsed':
      state.document.tracks.forEach((track) => {
        track.collapsed = true;
      });
      break;
    case 'edit-track-locked':
      state.document.tracks[0].locked = true;
      state.selection = ['video-2'];
      state.rightPanel = 'details';
      break;
    case 'edit-track-solo':
      state.document.tracks[1].solo = true;
      state.rightPanel = 'mix';
      break;
    case 'edit-preview-opening':
    case 'edit-preview-buffering':
    case 'edit-preview-degraded':
    case 'edit-preview-failed':
      state.previewStatus = scenario.slice('edit-preview-'.length) as EditorState['previewStatus'];
      break;
  }
  state.project.savedDocument =
    scenario === 'edit-project-discard' ? '' : editorDocumentIdentity(state.document);
  if (development) initializeDevelopmentEditor(state, requestedScenario);
  return state;
}

function initializeDevelopmentEditor(state: EditorState, scenario: string): void {
  state.authoredRevision = 0;
  state.projectSettingsRevision = 0;
  state.crossfade = true;
  state.trackDelete = null;
  state.project.path = state.project.name;
  state.project.operation = null;
  state.project.nextOperationId = 1;
  state.project.saveOutcome = 'success';
  state.project.recovered = false;
  state.project.recoveryCrossfade = true;
  if (scenario === 'v012-multitrack') {
    state.document.tracks.unshift({
      id: 'track-overlay',
      name: 'V2 Overlay',
      kind: 'video',
      muted: false,
      solo: false,
      locked: false,
      gain: 0,
    });
    state.document.clips.push({
      ...state.document.clips[0],
      id: 'video-overlay',
      trackId: 'track-overlay',
      linkedGroup: 'overlay',
      start: 20,
      duration: 35,
      scale: 45,
      x: 420,
      y: -210,
    });
    state.rightPanel = 'mix';
  }
  if (scenario.startsWith('v012-project-')) state.leftPanel = 'media';
  state.project.savedProjects = [
    {
      id: state.project.name,
      name: state.project.name,
      document: snapshotProjectDocument(state.document),
      crossfade: state.crossfade,
    },
  ];
  state.project.savedDocument = editorProjectIdentity(state);
  if (scenario === 'v012-project-recovery') {
    state.project.recovery = snapshotProjectDocument(state.document);
    state.document = createEditorState('edit-media-empty').document;
    state.project.name = 'Untitled project';
    state.project.path = null;
    state.project.savedDocument = editorProjectIdentity(state);
    state.project.dialog = 'recovery';
    state.playhead = 0;
  }
  if (scenario === 'v012-project-conflict' || scenario === 'v012-project-save-failed') {
    state.document = {
      ...state.document,
      clips: state.document.clips.map((clip) =>
        clip.id === 'audio-1' ? { ...clip, gain: -6 } : clip,
      ),
    };
    state.project.saveOutcome = scenario === 'v012-project-conflict' ? 'conflict' : 'write-failed';
    state.project.errorKind = state.project.saveOutcome;
    state.project.dialog = 'error';
    state.project.message = projectErrorMessage(state.project.errorKind);
  }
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
    ...(state.development ? { authoredRevision: (state.authoredRevision ?? 0) + 1 } : {}),
    document,
    selection,
    selectedJunction: document.junctions.some((j) => j.id === selectedJunction)
      ? selectedJunction
      : null,
    junctionPopup: document.junctions.some((j) => j.id === state.junctionPopup)
      ? state.junctionPopup
      : null,
    crossfade: state.development
      ? state.crossfade
      : document.junctions.some((j) => j.kind === 'crossfade'),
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

function projectErrorMessage(error: EditorProjectError): string {
  const messages: Record<EditorProjectError, string> = {
    'write-failed':
      'The project could not be saved. Your edits and the previous saved file are kept. Try again or choose another filename.',
    conflict: 'This project changed outside the editor. Use Save As to keep your edits.',
    occupied: 'Choose a new project filename to preserve the existing file.',
    unsupported: 'This project uses an unsupported file version.',
    damaged: 'The project is unreadable or damaged.',
    changed: 'The workspace changed after review. Review it and try again.',
  };
  return messages[error];
}

function projectFailure(state: EditorState, error: EditorProjectError): EditorState {
  return {
    ...state,
    project: {
      ...state.project,
      operation: null,
      dialog: 'error',
      errorKind: error,
      message: projectErrorMessage(error),
      pendingAction: null,
      pendingProjectId: null,
    },
  };
}

function snapshotProjectDocument(document: EditorDocument): EditorDocument {
  return structuredClone({
    ...document,
    tracks: document.tracks.map((track) => ({ ...track, solo: false, collapsed: false })),
  });
}

function startProjectOperation(
  state: EditorState,
  kind: EditorProjectOperation['kind'],
  name: string,
  document: EditorDocument,
  crossfade: boolean,
  result: EditorProjectOperation['result'] = 'success',
): EditorState {
  const id = state.project.nextOperationId ?? 1;
  return {
    ...state,
    playing: false,
    project: {
      ...state.project,
      dialog: 'none',
      errorKind: undefined,
      message: '',
      nextOperationId: id + 1,
      operation: {
        id,
        kind,
        name,
        document: snapshotProjectDocument(document),
        crossfade,
        reviewedDocument: editorProjectIdentity(state),
        reviewedRevision: projectReviewRevision(state),
        result,
      },
    },
  };
}

function completeProjectOperation(state: EditorState, id: number): EditorState {
  const operation = state.project.operation;
  if (!state.development || !operation || operation.id !== id) return state;
  if (operation.result !== 'success') {
    const failed = projectFailure(state, operation.result);
    return {
      ...failed,
      project: {
        ...failed.project,
        saveOutcome: operation.result === 'write-failed' ? 'success' : state.project.saveOutcome,
      },
    };
  }
  if (operation.kind === 'save') {
    const saved: EditorProjectSnapshot = {
      id: operation.name,
      name: operation.name,
      document: operation.document,
      crossfade: operation.crossfade,
    };
    const next: EditorState = {
      ...state,
      project: {
        ...state.project,
        operation: null,
        path: operation.name,
        name: operation.name,
        savedDocument: editorProjectIdentity({
          development: true,
          document: operation.document,
          crossfade: operation.crossfade,
        }),
        savedProjects: [
          ...state.project.savedProjects.filter((project) => project.id !== saved.id),
          saved,
        ],
        recovered: false,
        recovery: state.project.recovered ? null : state.project.recovery,
        errorKind: undefined,
        saveOutcome: 'success',
        message: 'Project saved.',
      },
    };
    if (!next.project.pendingAction) return next;
    if (editorProjectDirty(next))
      return {
        ...next,
        project: {
          ...next.project,
          dialog: 'discard',
          reviewedDocument: editorProjectIdentity(next),
          reviewedRevision: projectReviewRevision(next),
        },
      };
    return finishProjectAction(next, next.project.pendingAction);
  }
  if (
    operation.reviewedDocument !== editorProjectIdentity(state) ||
    operation.reviewedRevision !== projectReviewRevision(state)
  )
    return projectFailure(state, 'changed');
  const recovered = operation.kind === 'recover';
  return {
    ...state,
    document: structuredClone(operation.document),
    crossfade: operation.crossfade,
    authoredRevision: (state.authoredRevision ?? 0) + 1,
    selection: [],
    selectedJunction: null,
    junctionPopup: null,
    sourceChoice: null,
    sourceReplacement: null,
    past: [],
    future: [],
    playing: false,
    playhead: 0,
    timeRange: null,
    selectedGap: null,
    pendingImports: [],
    trackDelete: null,
    rangeTracks: operation.document.tracks.map((track) => track.id),
    project: {
      ...state.project,
      operation: null,
      dialog: 'none',
      path: recovered ? null : operation.name,
      name: recovered ? 'Untitled project' : operation.name,
      recovered,
      savedDocument: editorProjectIdentity({
        development: true,
        document: operation.document,
        crossfade: operation.crossfade,
      }),
      pendingAction: null,
      pendingProjectId: null,
      errorKind: undefined,
      message: recovered
        ? 'Recovered as an unsaved copy. Save As keeps this version and retires its recovery snapshot.'
        : 'Project opened.',
    },
  };
}

export function canReorderEditorTrack(state: EditorState, id: string, direction: -1 | 1): boolean {
  const index = state.document.tracks.findIndex((track) => track.id === id);
  const next = index + direction;
  if (index < 0 || next < 0 || next >= state.document.tracks.length) return false;
  return (
    !state.development ||
    (!state.document.tracks[index].locked &&
      state.document.tracks[index].kind === state.document.tracks[next].kind)
  );
}

function deleteEditorTrack(state: EditorState, id: string): EditorState {
  const tracks = state.document.tracks.filter((track) => track.id !== id);
  const needsVideo = !tracks.some((track) => track.kind === 'video');
  if (needsVideo)
    tracks.unshift({
      id: `track-${state.nextId}`,
      name: 'V1',
      kind: 'video',
      muted: false,
      solo: false,
      locked: false,
      gain: 0,
    });
  const clips = state.document.clips.filter((clip) => clip.trackId !== id);
  return {
    ...commit(
      state,
      { ...state.document, tracks, clips },
      state.selection.filter((selected) => clips.some((clip) => clip.id === selected)),
    ),
    trackDelete: null,
    rangeTracks: state.rangeTracks.filter((track) => track !== id),
    nextId: state.nextId + Number(needsVideo),
  };
}

function finishProjectAction(state: EditorState, action: EditorProjectAction): EditorState {
  if (action === 'open' && !state.project.pendingProjectId)
    return { ...state, project: { ...state.project, dialog: 'open', pendingAction: null } };
  const saved = state.project.savedProjects.find(
    (project) => project.id === state.project.pendingProjectId,
  );
  if (state.development && action !== 'new') {
    const snapshot = action === 'recover' ? state.project.recovery : saved?.document;
    if (!snapshot) return projectFailure(state, 'damaged');
    return startProjectOperation(
      state,
      action,
      saved?.name ?? 'Recovered project',
      snapshot,
      action === 'recover' ? (state.project.recoveryCrossfade ?? true) : (saved?.crossfade ?? true),
      saved?.status === 'unsupported' || saved?.status === 'damaged' ? saved.status : 'success',
    );
  }
  const document =
    action === 'new'
      ? state.development
        ? createEditorState('edit-media-empty').document
        : { ...state.document, clips: [], junctions: [], sources: [] }
      : action === 'recover'
        ? state.project.recovery
        : saved?.document;
  if (!document)
    return {
      ...state,
      project: {
        ...state.project,
        dialog: 'error',
        message: 'The selected fixture project is unavailable.',
        pendingAction: null,
      },
    };
  return {
    ...state,
    ...(state.development
      ? {
          crossfade: true,
          authoredRevision: (state.authoredRevision ?? 0) + 1,
          trackDelete: null,
          rangeTracks: [],
        }
      : {}),
    document: structuredClone(document),
    selection: [],
    selectedJunction: null,
    junctionPopup: null,
    sourceChoice: null,
    sourceReplacement: null,
    past: [],
    future: [],
    playing: false,
    playhead: 0,
    timeRange: null,
    selectedGap: null,
    pendingImports: [],
    project: {
      ...state.project,
      name:
        action === 'new'
          ? state.development
            ? 'Untitled project'
            : 'Untitled project.exoproj'
          : action === 'recover'
            ? 'Recovered project.exoproj'
            : saved!.name,
      savedDocument:
        action === 'recover'
          ? ''
          : editorProjectIdentity({
              development: state.development,
              document,
              crossfade: state.development ? true : state.crossfade,
            }),
      ...(state.development
        ? { path: null, recovered: false, operation: null, errorKind: undefined }
        : {}),
      dialog: 'none',
      pendingAction: null,
      pendingProjectId: null,
      recovery: action === 'recover' ? null : state.project.recovery,
      message:
        action === 'recover'
          ? 'Recovery fixture opened. Save to keep this version in the session.'
          : '',
    },
  };
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  const end = timelineEnd(state.document);
  switch (action.type) {
    case 'LOAD':
      return createEditorState(action.scenario, action.development ?? false);
    case 'SELECT': {
      const ids = affected(state, action.id).map((c) => c.id);
      return {
        ...state,
        selection: action.additive ? [...new Set([...state.selection, ...ids])] : ids,
        selectedJunction: null,
        junctionPopup: null,
        selectedGap: null,
      };
    }
    case 'CLEAR_SELECTION':
      return {
        ...state,
        selection: [],
        selectedJunction: null,
        junctionPopup: null,
        selectedGap: null,
      };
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
      const loopStart = state.loop && state.timeRange ? state.timeRange.start : 0;
      const loopEnd = state.loop && state.timeRange ? Math.min(end, state.timeRange.end) : end;
      const loopDuration = loopEnd - loopStart;
      return {
        ...state,
        playhead:
          next >= loopEnd && state.loop && loopDuration > 0
            ? loopStart + ((next - loopStart) % loopDuration)
            : Math.min(next, end),
        playing: next < end || (state.loop && loopDuration > 0),
      };
    }
    case 'ZOOM':
      return { ...state, zoom: clamp(action.value, 0.5, 8) };
    case 'OPTION':
      return {
        ...state,
        [action.key]: action.value,
        ...(state.development && action.key === 'crossfade' && action.value !== state.crossfade
          ? { projectSettingsRevision: (state.projectSettingsRevision ?? 0) + 1 }
          : {}),
      };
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
        ...(state.development ? { authoredRevision: (state.authoredRevision ?? 0) + 1 } : {}),
        document: {
          ...entry.document,
          tracks: entry.document.tracks.map((track) => {
            const current = state.document.tracks.find((item) => item.id === track.id);
            return {
              ...track,
              solo: current?.solo ?? false,
              ...(current?.collapsed === undefined ? {} : { collapsed: current.collapsed }),
            };
          }),
        },
        past: backwards ? state.past.slice(0, -1) : [...state.past, current],
        future: backwards ? [...state.future, current] : state.future.slice(0, -1),
        playhead: Math.min(state.playhead, timelineEnd(entry.document)),
        crossfade: state.development
          ? state.crossfade
          : entry.document.junctions.some((j) => j.kind === 'crossfade'),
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
      if (action.field !== 'gain' && state.autoKey) {
        const clip = state.document.clips.find((item) => item.id === action.id);
        return clip
          ? editorReducer(state, {
              type: 'KEYFRAME_SET',
              id: action.id,
              field: action.field,
              time: clip.sourceIn + state.playhead - clip.start,
              value: action.value,
            })
          : state;
      }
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
      const added: EditorTrack = {
        id: `track-${state.nextId}`,
        kind: action.kind,
        name: `${action.kind === 'video' ? 'V' : 'A'}${index}`,
        muted: false,
        solo: false,
        locked: false,
        gain: 0,
      };
      return {
        ...commit(state, {
          ...state.document,
          tracks:
            state.development && action.kind === 'video'
              ? [added, ...state.document.tracks]
              : [...state.document.tracks, added],
        }),
        nextId: state.nextId + 1,
      };
    }
    case 'TRACK_TOGGLE': {
      const track = state.document.tracks.find((item) => item.id === action.id);
      if (!track || (track.locked && action.field === 'muted')) return state;
      const document = {
        ...state.document,
        tracks: state.document.tracks.map((t) =>
          t.id === action.id ? { ...t, [action.field]: !t[action.field] } : t,
        ),
      };
      return action.field === 'solo' ? { ...state, document } : commit(state, document);
    }
    case 'TRACK_GAIN': {
      const track = state.document.tracks.find((item) => item.id === action.id);
      if (!track || track.kind !== 'audio' || track.locked || !Number.isFinite(action.value))
        return state;
      return commit(state, {
        ...state.document,
        tracks: state.document.tracks.map((item) =>
          item.id === action.id
            ? { ...item, gain: Math.round(clamp(action.value, -60, 12) * 10) / 10 }
            : item,
        ),
      });
    }
    case 'TRACK_COLLAPSE':
      return {
        ...state,
        document: {
          ...state.document,
          tracks: state.document.tracks.map((track) =>
            track.id === action.id ? { ...track, collapsed: !track.collapsed } : track,
          ),
        },
      };
    case 'TRACK_DELETE_REQUEST': {
      const track = state.document.tracks.find((item) => item.id === action.id);
      if (!state.development || !track || track.locked) return state;
      return state.document.clips.some((clip) => clip.trackId === action.id)
        ? {
            ...state,
            trackDelete: {
              id: action.id,
              reviewedDocument: editorDocumentIdentity(state.document),
              reviewedRevision: state.authoredRevision ?? 0,
            },
          }
        : deleteEditorTrack(state, action.id);
    }
    case 'TRACK_DELETE_CONFIRM': {
      const review = state.trackDelete;
      if (
        !state.development ||
        !review ||
        review.reviewedDocument !== editorDocumentIdentity(state.document) ||
        review.reviewedRevision !== state.authoredRevision ||
        state.document.tracks.find((track) => track.id === review.id)?.locked
      )
        return state;
      return deleteEditorTrack(state, review.id);
    }
    case 'TRACK_DELETE_CANCEL':
      return state.development ? { ...state, trackDelete: null } : state;
    case 'AUTO_KEY':
      return { ...state, autoKey: action.value };
    case 'ANIMATION_EXPANDED':
      return { ...state, animationExpanded: action.value };
    case 'KEYFRAME_TOGGLE':
    case 'KEYFRAME_SET':
    case 'KEYFRAME_INTERPOLATION': {
      const clip = state.document.clips.find((item) => item.id === action.id);
      if (
        !clip ||
        !unlocked(state, [clip]) ||
        state.document.tracks.find((track) => track.id === clip.trackId)?.kind !== 'video'
      )
        return state;
      const time = frame(
        action.type === 'KEYFRAME_SET' ? action.time : clip.sourceIn + state.playhead - clip.start,
      );
      if (!Number.isFinite(time) || time < clip.sourceIn || time >= clip.sourceIn + clip.duration)
        return state;
      const keys = clip.keyframes?.[action.field] || [];
      const existing = keys.find((key) => Math.abs(key.time - time) < FRAME / 2);
      let next: EditorKeyframe[];
      if (action.type === 'KEYFRAME_INTERPOLATION') {
        if (!existing || !['linear', 'smooth', 'hold'].includes(action.value)) return state;
        next = keys.map((key) =>
          key === existing ? { ...key, interpolation: action.value } : key,
        );
      } else if (action.type === 'KEYFRAME_TOGGLE' && existing)
        next = keys.filter((key) => key !== existing);
      else {
        const limits = {
          opacity: [0, 100],
          scale: [1, 400],
          rotation: [-360, 360],
          x: [-1920, 1920],
          y: [-1080, 1080],
        };
        const raw =
          action.type === 'KEYFRAME_SET'
            ? action.value
            : editorClipValue(clip, action.field, state.playhead);
        if (!Number.isFinite(raw)) return state;
        next = [
          ...keys.filter((key) => key !== existing),
          {
            time,
            value: clamp(raw, limits[action.field][0], limits[action.field][1]),
            interpolation: existing?.interpolation ?? 'linear',
          },
        ].sort((a, b) => a.time - b.time);
      }
      return commit(state, {
        ...state.document,
        clips: state.document.clips.map((item) =>
          item.id === clip.id
            ? { ...item, keyframes: { ...item.keyframes, [action.field]: next } }
            : item,
        ),
      });
    }
    case 'GAIN_POINT_SET':
    case 'GAIN_POINT_REMOVE': {
      const clip = state.document.clips.find((item) => item.id === action.id);
      if (
        !clip ||
        !unlocked(state, [clip]) ||
        state.document.tracks.find((track) => track.id === clip.trackId)?.kind !== 'audio' ||
        !Number.isFinite(action.time) ||
        action.time < clip.sourceIn ||
        action.time >= clip.sourceIn + clip.duration
      )
        return state;
      if (action.type === 'GAIN_POINT_SET' && !Number.isFinite(action.value)) return state;
      const time = Math.round(action.time * 48000) / 48000;
      const keys = (clip.gainPoints || []).filter(
        (key) =>
          key.time !== time &&
          (action.type !== 'GAIN_POINT_SET' || key.time !== action.previousTime),
      );
      if (action.type === 'GAIN_POINT_SET') {
        const timelineTime = clip.start + time - clip.sourceIn;
        const rangeGain = editorGainAt({ ...clip, gainPoints: [] }, timelineTime);
        keys.push({
          time,
          value: clamp(action.value, -60, 24) - rangeGain,
          interpolation: 'linear',
        });
      }
      return commit(state, {
        ...state.document,
        clips: state.document.clips.map((item) =>
          item.id === clip.id
            ? { ...item, gainPoints: keys.sort((a, b) => a.time - b.time) }
            : item,
        ),
      });
    }
    case 'CLIP_FADE':
    case 'CLIP_FADE_CURVE': {
      const clip = state.document.clips.find((item) => item.id === action.id);
      if (!clip || !unlocked(state, [clip])) return state;
      if (action.type === 'CLIP_FADE' && !Number.isFinite(action.value)) return state;
      return commit(state, {
        ...state.document,
        clips: state.document.clips.map((item) =>
          item.id !== clip.id
            ? item
            : action.type === 'CLIP_FADE_CURVE'
              ? { ...item, fadeCurve: action.value }
              : {
                  ...item,
                  [action.field]: clamp(
                    action.value,
                    0,
                    clip.duration - (clip[action.field === 'fadeIn' ? 'fadeOut' : 'fadeIn'] ?? 0),
                  ),
                },
        ),
      });
    }
    case 'TIME_RANGE': {
      if (!Number.isFinite(action.value) || !end) return state;
      const current = state.timeRange || { start: 0, end };
      const value = frame(clamp(action.value, 0, end));
      const range =
        action.edge === 'start'
          ? { start: Math.min(value, current.end - FRAME), end: current.end }
          : { start: current.start, end: Math.max(current.start + FRAME, value) };
      return { ...state, timeRange: range };
    }
    case 'TIME_RANGE_CLEAR':
      return { ...state, timeRange: null };
    case 'RANGE_TRACK':
      return state.document.tracks.some((track) => track.id === action.id)
        ? {
            ...state,
            rangeTracks: action.included
              ? [...new Set([...state.rangeTracks, action.id])]
              : state.rangeTracks.filter((id) => id !== action.id),
          }
        : state;
    case 'RANGE_GAIN': {
      if (!state.timeRange || !Number.isFinite(action.value) || action.value === 0) return state;
      const range = state.timeRange;
      const clips = state.document.clips.filter(
        (clip) =>
          state.rangeTracks.includes(clip.trackId) &&
          state.document.tracks.find((track) => track.id === clip.trackId)?.kind === 'audio' &&
          clip.start < range.end &&
          clip.start + clip.duration > range.start,
      );
      if (!unlocked(state, clips)) return state;
      const ramp = Math.min(0.08, (range.end - range.start) / 4);
      const next = state.document.clips.map((clip) =>
        clips.includes(clip)
          ? {
              ...clip,
              gainRanges: [
                ...(clip.gainRanges || []),
                {
                  start: range.start + clip.sourceIn - clip.start,
                  end: range.end + clip.sourceIn - clip.start,
                  ramp,
                  value: Math.round(action.value * 10) / 10,
                },
              ],
            }
          : clip,
      );
      if (
        next.some((clip) =>
          [range.start + ramp, (range.start + range.end) / 2, range.end - ramp].some(
            (time) => editorGainAt(clip, time) < -60 || editorGainAt(clip, time) > 24,
          ),
        )
      )
        return state;
      return commit(state, { ...state.document, clips: next });
    }
    case 'RANGE_REMOVE': {
      const range = state.timeRange;
      if (!range || state.document.tracks.some((track) => track.locked)) return state;
      const width = range.end - range.start;
      const clips = state.document.clips.flatMap((clip) => {
        const finish = clip.start + clip.duration;
        if (finish <= range.start) return [clip];
        if (clip.start >= range.end) return [{ ...clip, start: clip.start - width }];
        const before =
          clip.start < range.start ? [{ ...clip, duration: range.start - clip.start }] : [];
        const after =
          finish > range.end
            ? [
                {
                  ...clip,
                  id: before.length ? `${clip.id}-range-${state.nextId}` : clip.id,
                  start: range.start,
                  sourceIn: clip.sourceIn + range.end - clip.start,
                  duration: finish - range.end,
                },
              ]
            : [];
        return [...before, ...after];
      });
      return {
        ...commit(state, { ...state.document, clips }, []),
        timeRange: null,
        nextId: state.nextId + 1,
      };
    }
    case 'GAP_SELECT':
      return {
        ...state,
        selectedGap: { start: action.start, end: action.end, trackId: action.trackId },
        selection: [],
        selectedJunction: null,
        rightPanel: 'details',
      };
    case 'GAP_CLOSE': {
      const gap = state.selectedGap;
      if (!gap || state.document.tracks.some((track) => track.locked)) return state;
      return {
        ...commit(state, {
          ...state.document,
          clips: state.document.clips.map((clip) =>
            clip.start >= gap.end ? { ...clip, start: clip.start - (gap.end - gap.start) } : clip,
          ),
        }),
        selectedGap: null,
      };
    }
    case 'PREVIEW_RETRY':
      return { ...state, previewStatus: 'ready' };
    case 'VOLUME_POPUP':
      return { ...state, volumePopup: action.open };
    case 'TRACK_REORDER': {
      const tracks = [...state.document.tracks],
        index = tracks.findIndex((t) => t.id === action.id),
        next = index + action.direction;
      if (!canReorderEditorTrack(state, action.id, action.direction)) return state;
      [tracks[index], tracks[next]] = [tracks[next], tracks[index]];
      return commit(state, { ...state.document, tracks });
    }
    case 'MEDIA_TAB':
      return { ...state, mediaTab: action.tab };
    case 'FOLDER_ADD':
      return { ...state, mediaTab: 'folders', folderAdded: true, folderExpanded: true };
    case 'FOLDER_REMOVE':
      return { ...state, folderAdded: false, folderExpanded: false };
    case 'FOLDER_EXPAND':
      return { ...state, folderExpanded: !state.folderExpanded };
    case 'IMPORT_FIXTURE': {
      const source =
        action.fixture === 'intro'
          ? { ...fixtureSource('practice', 'Intro card.mp4', 'video', 8), id: 'source-intro' }
          : fixtureSource('commentary', 'Commentary.wav', 'audio', 60);
      if (state.document.sources.some((item) => item.id === source.id))
        return { ...state, pendingImports: [...new Set([...state.pendingImports, source.id])] };
      return {
        ...commit(state, { ...state.document, sources: [...state.document.sources, source] }),
        pendingImports: [...state.pendingImports, source.id],
        mediaTab: 'project',
      };
    }
    case 'IMPORT_CANCEL':
      return { ...state, pendingImports: [] };
    case 'PLACE_IMPORTED': {
      if (!state.pendingImports.length) return state;
      let next = state;
      for (const sourceId of state.pendingImports)
        next = editorReducer(next, { type: 'ADD_MEDIA', sourceId });
      return {
        ...commit(state, next.document, next.selection),
        pendingImports: [],
        nextId: next.nextId,
      };
    }
    case 'SOURCE_CHOICE_OPEN': {
      const source = state.document.sources.find((item) => item.id === action.sourceId);
      return source?.available && source.audioStreams.length
        ? {
            ...state,
            playing: false,
            sourceChoice: {
              sourceId: source.id,
              selectedStreams: [...source.selectedStreams],
              overlapConfirmed: source.overlapConfirmed,
            },
          }
        : state;
    }
    case 'SOURCE_CHOICE_STREAM': {
      const choice = state.sourceChoice;
      const review = sourceChoiceReview(state);
      if (!choice || !review?.source.audioStreams.some((stream) => stream.id === action.id))
        return state;
      return {
        ...state,
        sourceChoice: {
          ...choice,
          selectedStreams: action.selected
            ? [...new Set([...choice.selectedStreams, action.id])]
            : choice.selectedStreams.filter((id) => id !== action.id),
          overlapConfirmed: false,
        },
      };
    }
    case 'SOURCE_CHOICE_OVERLAP':
      return state.sourceChoice
        ? { ...state, sourceChoice: { ...state.sourceChoice, overlapConfirmed: action.value } }
        : state;
    case 'SOURCE_CHOICE_CANCEL':
      return { ...state, sourceChoice: null };
    case 'SOURCE_CHOICE_APPLY': {
      const review = sourceChoiceReview(state);
      if (!review?.canApply || !state.sourceChoice) return state;
      return {
        ...commit(state, {
          ...state.document,
          sources: state.document.sources.map((source) =>
            source.id === review.source.id
              ? {
                  ...source,
                  selectedStreams: review.selected,
                  overlapConfirmed: review.overlapRequired && state.sourceChoice!.overlapConfirmed,
                }
              : source,
          ),
        }),
        sourceChoice: null,
      };
    }
    case 'PROJECT_DIALOG':
      return state.development && state.project.operation
        ? state
        : {
            ...state,
            project: {
              ...state.project,
              dialog: action.dialog,
              message: '',
              ...(state.development ? { errorKind: undefined } : {}),
            },
          };
    case 'PROJECT_REQUEST':
      if (state.development && state.project.operation) return state;
      return editorProjectDirty(state)
        ? {
            ...state,
            playing: false,
            project: {
              ...state.project,
              dialog: 'discard',
              pendingAction: action.action,
              ...(state.development
                ? {
                    reviewedDocument: editorProjectIdentity(state),
                    reviewedRevision: projectReviewRevision(state),
                  }
                : {}),
            },
          }
        : finishProjectAction(state, action.action);
    case 'PROJECT_CANCEL':
      if (state.development && state.project.operation) return state;
      return {
        ...state,
        project: { ...state.project, dialog: 'none', pendingAction: null, pendingProjectId: null },
      };
    case 'PROJECT_DISCARD':
      if (state.development && state.project.operation) return state;
      if (
        state.development &&
        state.project.pendingAction &&
        (state.project.reviewedDocument !== editorProjectIdentity(state) ||
          state.project.reviewedRevision !== projectReviewRevision(state))
      )
        return projectFailure(state, 'changed');
      return state.project.pendingAction
        ? finishProjectAction(state, state.project.pendingAction)
        : state;
    case 'PROJECT_SAVE': {
      const name = action.name.trim();
      if (!name) return state;
      const normalized = name.endsWith('.exoproj') ? name : `${name}.exoproj`;
      if (state.development) {
        if (state.project.operation) return state;
        if (!action.saveAs && !state.project.path)
          return { ...state, project: { ...state.project, dialog: 'save', errorKind: undefined } };
        if (
          normalized !== state.project.path &&
          state.project.savedProjects.some((project) => project.id === normalized)
        )
          return projectFailure(state, 'occupied');
        const outcome =
          normalized === state.project.path ? (state.project.saveOutcome ?? 'success') : 'success';
        return startProjectOperation(
          state,
          'save',
          normalized,
          state.document,
          state.crossfade,
          outcome,
        );
      }
      const saved = { id: normalized, name: normalized, document: structuredClone(state.document) };
      const next = {
        ...state,
        project: {
          ...state.project,
          name: normalized,
          savedDocument: editorDocumentIdentity(state.document),
          dialog: 'none' as const,
          message: 'Project saved in this simulated session.',
          savedProjects: [
            ...state.project.savedProjects.filter((project) => project.id !== normalized),
            saved,
          ],
        },
      };
      return state.project.pendingAction
        ? finishProjectAction(next, state.project.pendingAction)
        : next;
    }
    case 'PROJECT_OPERATION_COMPLETE':
      return completeProjectOperation(state, action.id);
    case 'PROJECT_OPEN_SAVED': {
      if (state.development && state.project.operation) return state;
      if (!state.project.savedProjects.some((project) => project.id === action.id)) return state;
      return editorReducer(
        { ...state, project: { ...state.project, pendingProjectId: action.id } },
        { type: 'PROJECT_REQUEST', action: 'open' },
      );
    }
    case 'EXPORT_OPTION':
      return state.exportJob.status === 'running'
        ? state
        : {
            ...state,
            exportJob: { status: 'idle', progress: 0 },
            exportOptions: { ...state.exportOptions, [action.key]: action.value },
          };
    case 'EXPORT_REVIEW':
      return !editorExportRange(state) ||
        state.document.clips.some((clip) => clip.missing) ||
        !state.exportOptions.filename.trim()
        ? state
        : {
            ...state,
            exportJob: { status: 'review', progress: 0, document: structuredClone(state.document) },
          };
    case 'EXPORT_RESET':
      return { ...state, exportJob: { status: 'idle', progress: 0 } };
    case 'EXPORT_FAIL':
      return state.exportJob.status === 'running'
        ? { ...state, exportJob: { ...state.exportJob, status: 'failed', error: action.message } }
        : state;
    case 'EXPORT_START':
      return !end ||
        state.document.clips.some((c) => c.missing) ||
        !state.exportOptions.filename.trim() ||
        !editorExportRange(state) ||
        (state.exportOptions.audio === 'original' && Boolean(editorOriginalStreamsReason(state)))
        ? state
        : {
            ...state,
            exportJob: {
              status: 'running',
              progress: 0,
              document: structuredClone(state.document),
            },
            playing: false,
          };
    case 'EXPORT_TICK': {
      if (state.exportJob.status !== 'running') return state;
      const progress = clamp(state.exportJob.progress + action.delta, 0, 100);
      return {
        ...state,
        exportJob: {
          ...state.exportJob,
          progress,
          status: progress === 100 ? 'complete' : 'running',
        },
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
        ? {
            ...state,
            sourceReplacement: {
              ...replacementDraft(source),
              ...(state.development
                ? {
                    reviewedDocument: editorDocumentIdentity(state.document),
                    reviewRevision: state.authoredRevision ?? 0,
                  }
                : {}),
            },
            playing: false,
          }
        : state;
    }
    case 'REPLACEMENT_CANCEL':
      return { ...state, sourceReplacement: null };
    case 'REPLACEMENT_CHOOSE': {
      const source = state.document.sources.find(
        (item) => item.id === state.sourceReplacement?.sourceId,
      );
      return source && ['recovered', 'changed', 'short'].includes(action.candidate)
        ? {
            ...state,
            sourceReplacement: {
              ...replacementDraft(source, action.candidate),
              ...(state.development
                ? {
                    reviewedDocument: editorDocumentIdentity(state.document),
                    reviewRevision: state.authoredRevision ?? 0,
                  }
                : {}),
            },
          }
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
              reviewRevision: state.development
                ? (state.authoredRevision ?? 0)
                : state.sourceReplacement.reviewRevision + 1,
              ...(state.development
                ? { reviewedDocument: editorDocumentIdentity(state.document) }
                : {}),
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
      if (action.at !== undefined && !Number.isFinite(action.at)) return state;
      if (source.audioStreams.length && !source.selectedStreams.length)
        return editorReducer(state, { type: 'SOURCE_CHOICE_OPEN', sourceId: source.id });
      const tracks = [...state.document.tracks];
      const video = state.document.tracks.find((t) => t.kind === 'video' && !t.locked);
      const audio = tracks
        .filter((t) => t.kind === 'audio' && !t.locked)
        .slice(0, source.selectedStreams.length);
      while (audio.length < source.selectedStreams.length) {
        const index = tracks.filter((track) => track.kind === 'audio').length + 1;
        const track: EditorTrack = {
          id: `track-media-${state.nextId}-${index}`,
          kind: 'audio',
          name: `A${index} ${source.audioStreams.find((stream) => stream.id === source.selectedStreams[audio.length])?.name ?? ''}`.trim(),
          muted: false,
          solo: false,
          locked: false,
          gain: 0,
        };
        tracks.push(track);
        audio.push(track);
      }
      if ((source.kind === 'video' && !video) || (source.kind === 'audio' && !audio.length))
        return state;
      const group = `media-${state.nextId}`;
      const additions = [...(source.kind === 'video' && video ? [video] : []), ...audio].map(
        (t) => ({
          id: `${group}-${t.id}`,
          sourceId: source.id,
          trackId: t.id,
          name: source.name,
          start: frame(Math.max(0, action.at ?? end)),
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
          { ...state.document, tracks, clips: [...state.document.clips, ...additions] },
          additions.map((c) => c.id),
        ),
        nextId: state.nextId + 1,
      };
    }
  }
}
