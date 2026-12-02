import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import {
  Button,
  Checkbox,
  Dialog,
  Icon,
  IconButton,
  Menu,
  Notice,
  NumberField,
  RidgeScene,
  Select,
  Slider,
  TextField,
  Waveform,
} from '../components';
import { Editable } from '../inspector/Editable';
import { useT, useText } from '../locales';
import { useDevelopmentTarget } from '../targets/development';
import {
  createEditorState,
  canCreateCrossfade,
  editorReducer,
  canReorderEditorTrack,
  editorDocumentIdentity,
  FRAME,
  parseTimecode,
  timecode,
  timelineEnd,
  timelineTimeAt,
  junctionGains,
  sourceReplacementReview,
  editorClipValue,
  type EditorClip,
  type EditorAction,
  type EditorState,
  type EditorJunction,
  type JunctionCurve,
  type ReplacementCandidate,
  type SourceReplacementIssue,
} from '../mocks/editor';
import { EditorSourceBrowser, EditorSourceChoice } from './editor/EditorSourceBrowser';
import { EditorProjectAccess, EditorProjectDialogs } from './editor/EditorProjectActions';
import { EditorMixPanel } from './editor/EditorMixPanel';
import { EditorExportPanel } from './editor/EditorExportPanel';
import {
  EditorVideoProperties,
  EditorGainEnvelope,
  EditorClipFades,
  EditorRangeInspector,
  EditorClipAutomation,
} from './editor/EditorAnimation';
import './editor.css';

const SOURCE = 'app/quick/ExoSnap/Quick/';
type Drag = {
  id: string;
  pointerId: number;
  mode: 'move' | 'start' | 'end';
  originX: number;
  time: number;
  start: number;
  duration: number;
  trackId: string;
  group: string;
  moved: boolean;
};

function EditorDraftInput({
  label,
  value,
  onCommit,
  disabled,
}: {
  label: string;
  value: string;
  onCommit: (value: string) => boolean;
  disabled?: boolean;
}) {
  const text = useText();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const cancelled = useRef(false);
  return (
    <div
      className="editor-junction-draft"
      onBlur={() => {
        if (draft !== null && !cancelled.current && !onCommit(draft)) {
          setError(text('Gib einen gültigen Wert ein.', 'Enter a valid value.'));
          return;
        }
        cancelled.current = false;
        setDraft(null);
        setError('');
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          (event.target as HTMLInputElement).blur();
        }
        if (event.key === 'Escape' && draft !== null) {
          event.preventDefault();
          event.stopPropagation();
          cancelled.current = true;
          setDraft(null);
          setError('');
          (event.target as HTMLInputElement).blur();
        }
      }}
    >
      <TextField
        label={label}
        value={draft ?? value}
        onChange={setDraft}
        disabled={disabled}
        error={error}
      />
    </div>
  );
}

function JunctionCurvePreview({
  junction,
  audio = false,
}: {
  junction: EditorJunction;
  audio?: boolean;
}) {
  const text = useText();
  const samples = Array.from({ length: 41 }, (_, i) =>
    junctionGains(junction, junction.start + ((junction.end - junction.start) * i) / 40, audio),
  );
  const path = (channel: 'incoming' | 'outgoing') =>
    samples
      .map((sample, i) => `${i ? 'L' : 'M'}${i * 2.5},${100 - sample[channel] * 100}`)
      .join(' ');
  return (
    <svg
      className="editor-junction-curve"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      role="img"
      aria-label={text('Vorschau der Überblendkurven', 'Crossfade curve preview')}
      data-curve={junction.curve}
    >
      <path className="editor-curve-outgoing" d={path('outgoing')} />
      <path className="editor-curve-incoming" d={path('incoming')} />
    </svg>
  );
}

function JunctionFields({
  junction,
  audio,
  locked,
  dispatch,
  placement,
}: {
  junction: EditorJunction;
  audio: boolean;
  locked: boolean;
  dispatch: Dispatch<EditorAction>;
  placement: 'popup' | 'inspector';
}) {
  const text = useText();
  const crossfade = junction.kind === 'crossfade';
  const fields: Array<'duration' | 'start' | 'end' | 'cut'> = crossfade
    ? placement === 'popup'
      ? ['duration', 'start', 'end']
      : ['start', 'end', 'duration']
    : ['cut'];
  const labels = {
    duration: text('Dauer', 'Duration'),
    start: text('Beginn', 'Start'),
    end: text('Ende', 'End'),
    cut: text('Schnittposition', 'Cut position'),
  };
  return (
    <Editable
      id={`editor.junction.${junction.id}.${placement}`}
      name="Junction properties"
      source={`${SOURCE}EditTimeline.qml`}
      layout="flow"
      container
      className="editor-junction-fields"
    >
      {fields.map((field) => (
        <Editable
          key={field}
          id={`editor.junction.${junction.id}.${placement}.${field}`}
          name={labels[field]}
          source={`${SOURCE}EditTimeField.qml`}
          layout="flow"
        >
          <EditorDraftInput
            label={labels[field]}
            disabled={locked}
            value={timecode(field === 'duration' ? junction.end - junction.start : junction[field])}
            onCommit={(value) => {
              const parsed = parseTimecode(value);
              if (parsed === null) return false;
              dispatch({ type: 'JUNCTION_TIME', id: junction.id, field, value: parsed });
              return true;
            }}
          />
        </Editable>
      ))}
      {crossfade && (
        <>
          <Select
            label={text('Kurve', 'Curve')}
            value={junction.curve}
            disabled={locked}
            options={[
              { value: 'linear', label: text('Linear', 'Linear') },
              { value: 'smooth', label: text('Sanft', 'Smooth') },
              { value: 'bias', label: text('Gewichtung', 'Bias') },
            ]}
            onChange={(curve) =>
              dispatch({ type: 'JUNCTION_CURVE', id: junction.id, curve: curve as JunctionCurve })
            }
          />
          {(placement === 'popup' || junction.curve === 'bias') && (
            <EditorDraftInput
              label={text('Kurvengewichtung', 'Curve bias')}
              disabled={locked}
              value={String(Math.round(junction.bias * 10000) / 100)}
              onCommit={(value) => {
                if (!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)\s*%?$/.test(value.trim())) return false;
                dispatch({
                  type: 'JUNCTION_CURVE',
                  id: junction.id,
                  curve: junction.curve,
                  bias: Number(value.replace('%', '').replace(',', '.').trim()) / 100,
                });
                return true;
              }}
            />
          )}
          {audio && (
            <Select
              label={text('Audioverstärkung', 'Audio gain law')}
              value={junction.audioLaw}
              disabled={locked}
              options={[
                { value: 'equal-gain', label: text('Gleiche Verstärkung', 'Equal Gain') },
                { value: 'equal-power', label: text('Gleiche Leistung', 'Equal Power') },
              ]}
              onChange={(value) =>
                dispatch({
                  type: 'JUNCTION_AUDIO_LAW',
                  id: junction.id,
                  value: value as EditorJunction['audioLaw'],
                })
              }
            />
          )}
        </>
      )}
      {placement === 'inspector' && <JunctionCurvePreview junction={junction} audio={audio} />}
      {crossfade && (
        <Button
          size="compact"
          disabled={locked}
          onClick={() => dispatch({ type: 'JUNCTION_CONVERT', id: junction.id })}
        >
          {text('In harten Schnitt umwandeln', 'Convert to hard cut')}
        </Button>
      )}
      <Button
        size="compact"
        disabled={locked}
        onClick={() => dispatch({ type: 'JUNCTION_REMOVE_OVERLAP', id: junction.id })}
      >
        {text('Überlappung entfernen', 'Remove overlap')}
      </Button>
    </Editable>
  );
}

function SourceReplacementDialog({
  state,
  dispatch,
}: {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
}) {
  const text = useText();
  const development = useDevelopmentTarget() && state.development;
  const review = sourceReplacementReview(state);
  const draft = state.sourceReplacement;
  if (!review || !draft) return null;
  const reasons: Record<SourceReplacementIssue, string> = {
    duration: text(
      'Der Ersatz ist für den vorhandenen Quellbereich zu kurz.',
      'Replacement is too short for the existing source range.',
    ),
    identity: text(
      'Der Inhalt ist anders. Bestätige die Übernahme seiner neuen Identität.',
      'The content differs. Confirm adoption of its new identity.',
    ),
    audio: text('Wähle mindestens einen Audiostream.', 'Choose at least one audio stream.'),
    overlap: text(
      'Bestätige, dass überlappende Streams gemeinsam enthalten sein sollen.',
      'Confirm that overlapping streams should be included together.',
    ),
    locked: text(
      'Entsperre jede betroffene Spur vor dem Ersetzen der Quelle.',
      'Unlock every affected track before replacing its source.',
    ),
    stale: text(
      'Die Quelle oder Timeline wurde geändert. Prüfe den Ersatz erneut.',
      'The source or timeline changed. Review the replacement again.',
    ),
  };
  const status = (
    <p
      className={`editor-source-replacement-status${review.canApply ? ' is-ready' : ''}`}
      role="status"
    >
      {draft.reviewRevision > 0 && `${text('Prüfung aktualisiert.', 'Review refreshed.')} `}
      {review.canApply
        ? text('Ersatz ist zum Übernehmen bereit.', 'Replacement is ready to apply.')
        : review.reasons.map((reason) => reasons[reason]).join(' ')}
    </p>
  );
  return (
    <div className="editor-source-replacement-dialog">
      <Dialog
        open
        title={text(
          `Quelle neu verbinden: ${review.source.name}`,
          `Relink source: ${review.source.name}`,
        )}
        onClose={() => dispatch({ type: 'REPLACEMENT_CANCEL' })}
        footer={
          <>
            {development && status}
            <Button size="compact" onClick={() => dispatch({ type: 'REPLACEMENT_CANCEL' })}>
              {text('Abbrechen', 'Cancel')}
            </Button>
            <Button size="compact" onClick={() => dispatch({ type: 'REPLACEMENT_REVIEW' })}>
              {text('Erneut prüfen', 'Review again')}
            </Button>
            <Button
              size="compact"
              tone="primary"
              disabled={!review.canApply}
              onClick={() => dispatch({ type: 'REPLACEMENT_APPLY' })}
            >
              {text('Übernehmen', 'Apply')}
            </Button>
          </>
        }
      >
        <Editable
          id="editor.source-replacement.review"
          name="Source replacement review"
          source={`${SOURCE}EditSourceReplacement.qml`}
          layout="flow"
          container
          className="editor-source-replacement-fields"
        >
          <p>
            {text(
              'Alle Clips dieser Quelle ändern sich gemeinsam. Clippositionen, Gruppen und Bearbeitungen bleiben erhalten.',
              'Every clip using this source will change together. Clip positions, groups and edits are preserved.',
            )}
          </p>
          <Select
            label={text('Ersatzbeispiel', 'Replacement sample')}
            value={draft.candidate}
            options={[
              { value: 'recovered', label: text('Wiederhergestellte Datei', 'Recovered content') },
              { value: 'changed', label: text('Geänderter Inhalt', 'Changed content') },
              { value: 'short', label: text('Zu kurzer Ausschnitt', 'Short excerpt') },
            ]}
            onChange={(candidate) =>
              dispatch({ type: 'REPLACEMENT_CHOOSE', candidate: candidate as ReplacementCandidate })
            }
          />
          <p className="editor-secondary editor-source-sample-note">
            {text(
              'Beispielmetadaten; es wird keine Datei gelesen.',
              'Sample metadata; no file is read.',
            )}
          </p>
          <p className="editor-source-replacement-paths">
            {text('Aktuell', 'Current')}: {review.source.path}
            <br />
            {text('Ersatz', 'Replacement')}: {review.candidate.path}
          </p>
          <p className="editor-source-replacement-proof">
            <span>
              {text('Erwartetes SHA-256', 'Expected SHA-256')}:{' '}
              <code>{review.source.fingerprint}</code>
            </span>
            <span>
              {text('Beobachtetes SHA-256', 'Observed SHA-256')}:{' '}
              <code>{review.candidate.fingerprint}</code>
            </span>
          </p>
          <p className="editor-secondary">
            {text('Ersatzdauer', 'Replacement duration')}: {timecode(review.candidate.duration)} ·{' '}
            {text('Benötigtes Quellende', 'Required source end')}:{' '}
            {timecode(review.requiredSourceEnd)}
          </p>
          <Checkbox
            label={text(
              'Geänderten Inhalt übernehmen und seine neue Identität festlegen',
              'Adopt changed content and establish its new identity',
            )}
            checked={draft.adoptChangedBytes}
            onChange={(value) => dispatch({ type: 'REPLACEMENT_ADOPT', value })}
          />
          <p>
            {text('Betroffene Clips', 'Affected clips')}: {review.affectedClips.length}
          </p>
          <ul
            className="editor-source-replacement-clips"
            aria-label={text('Betroffene Clips', 'Affected clips')}
          >
            {review.affectedClips.map((clip) => (
              <li key={clip.id}>
                {clip.name} ·{' '}
                {state.document.tracks.find((track) => track.id === clip.trackId)?.name} ·{' '}
                {timecode(clip.start)}–{timecode(clip.start + clip.duration)}
              </li>
            ))}
          </ul>
          {review.candidate.audioStreams.length > 0 && (
            <fieldset className="editor-source-replacement-streams">
              <legend>
                {text('Audiostreams des Ersatzes wählen', 'Choose the replacement audio streams')}
              </legend>
              {review.candidate.audioStreams.map((stream) => (
                <Checkbox
                  key={stream.id}
                  label={`${stream.name} · ${stream.role === 'mix' ? text('Gemischt', 'Mixed') : 'Audio'} · ${stream.channels} ${text('Kanäle', 'channels')}`}
                  checked={draft.selectedStreams.includes(stream.id)}
                  onChange={(selected) =>
                    dispatch({ type: 'REPLACEMENT_STREAM', id: stream.id, selected })
                  }
                />
              ))}
            </fieldset>
          )}
          {review.overlapRequired && (
            <Checkbox
              label={text(
                'Die benannten Streams trotz überlappender Inhalte gemeinsam einbeziehen',
                'Include the named streams together despite overlapping content',
              )}
              checked={draft.overlapConfirmed}
              onChange={(value) => dispatch({ type: 'REPLACEMENT_OVERLAP', value })}
            />
          )}
          {!development && status}
        </Editable>
      </Dialog>
    </div>
  );
}

export interface EditorProps {
  scenario?: string;
  state?: EditorState;
  dispatch?: Dispatch<EditorAction>;
  manageClock?: boolean;
}

export function Editor({
  scenario = 'edit-default',
  state,
  dispatch,
  manageClock = true,
}: EditorProps) {
  const development = useDevelopmentTarget();
  return state && dispatch ? (
    <EditorSession key={scenario} state={state} dispatch={dispatch} manageClock={manageClock} />
  ) : (
    <UncontrolledEditor
      key={`${scenario}:${development}`}
      scenario={scenario}
      manageClock={manageClock}
      development={development}
    />
  );
}

function UncontrolledEditor({
  scenario,
  manageClock,
  development,
}: {
  scenario: string;
  manageClock: boolean;
  development: boolean;
}) {
  const [state, dispatch] = useReducer(editorReducer, scenario, (value) =>
    createEditorState(value, development),
  );
  return <EditorSession state={state} dispatch={dispatch} manageClock={manageClock} />;
}

function EditorSession({
  state,
  dispatch,
  manageClock,
}: {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
  manageClock: boolean;
}) {
  const text = useText();
  const t = useT();
  const development = useDevelopmentTarget() && state.development;
  const [stageRatio, setStageRatio] = useState(0.63);
  const [panelWidth, setPanelWidth] = useState({ left: 300, right: 300 });
  const [pinned, setPinned] = useState({ left: state.panelsPinned, right: state.panelsPinned });
  const [timelineWidth, setTimelineWidth] = useState(1260);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const volumeOpen = state.volumePopup;
  const [volume, setVolume] = useState(80);
  const [timeDraft, setTimeDraft] = useState<string | null>(null);
  const cancelTimeDraft = useRef(false);
  const [timingOpen, setTimingOpen] = useState(false);
  const [numericDraftPending, setNumericDraftPending] = useState(false);
  const end = timelineEnd(state.document);
  const duration = Math.max(30, end + Math.max(2, end / 50));
  const headerWidth = timelineWidth < 1000 ? 96 : 168;
  const laneWidth = Math.max(260, timelineWidth - headerWidth);
  const pinnedLeft = pinned.left && timelineWidth >= 1000;
  const pinnedRight =
    pinned.right &&
    timelineWidth >= 1000 &&
    timelineWidth - 80 - (pinnedLeft ? panelWidth.left + 8 : 0) - panelWidth.right - 8 >= 480;
  const scale = (laneWidth * state.zoom) / duration;
  const interactionRef = useRef({ state, scale, headerWidth });
  const contentWidth = headerWidth + Math.max(laneWidth, duration * scale);
  const selected = state.document.clips.filter((c) => state.selection.includes(c.id));
  const selectedAudio = selected.filter(
    (c) => state.document.tracks.find((t) => t.id === c.trackId)?.kind === 'audio',
  );
  const selectedClip =
    selected.find((c) => state.document.tracks.find((t) => t.id === c.trackId)?.kind === 'video') ||
    selected[0];
  const selectedJunction = state.document.junctions.find((j) => j.id === state.selectedJunction);
  const popupJunction = state.document.junctions.find((j) => j.id === state.junctionPopup);
  const junctionLocked = (junction: EditorJunction) =>
    state.document.junctions
      .filter(
        (j) => j.id === junction.id || (state.linked && j.linkedGroup === junction.linkedGroup),
      )
      .some((j) => state.document.tracks.find((t) => t.id === j.trackId)?.locked);
  const previewClip = state.document.clips.find(
    (c) =>
      state.document.tracks.find((t) => t.id === c.trackId)?.kind === 'video' &&
      !state.document.tracks.find((t) => t.id === c.trackId)?.muted &&
      c.start <= state.playhead &&
      c.start + c.duration > state.playhead,
  );
  const previewLayers = development
    ? state.document.tracks
        .filter((track) => track.kind === 'video' && !track.muted)
        .reverse()
        .flatMap((track) =>
          state.document.clips.filter(
            (clip) =>
              clip.trackId === track.id &&
              clip.start <= state.playhead &&
              clip.start + clip.duration > state.playhead,
          ),
        )
    : [];
  const isMissing = development
    ? previewLayers.some((clip) => clip.missing)
    : Boolean(previewClip?.missing);
  const previewJunction = state.document.junctions.find(
    (j) =>
      j.trackId === previewClip?.trackId && state.playhead >= j.start && state.playhead < j.end,
  );
  const previewIncoming = previewJunction
    ? state.document.clips.find((c) => c.id === previewJunction.incoming)
    : undefined;
  const canEdit = selectedJunction
    ? selectedJunction.kind === 'crossfade' && !junctionLocked(selectedJunction)
    : selected.length > 0 &&
      selected.every((c) => !state.document.tracks.find((t) => t.id === c.trackId)?.locked);
  const canSplit =
    canEdit &&
    selected.some(
      (c) => state.playhead - c.start >= FRAME && c.start + c.duration - state.playhead >= FRAME,
    );

  useLayoutEffect(() => {
    interactionRef.current = { state, scale, headerWidth };
  }, [state, scale, headerWidth]);

  useEffect(() => {
    if (state.junctionPopup)
      rootRef.current?.querySelector<HTMLInputElement>('.editor-junction-dialog input')?.focus();
  }, [state.junctionPopup]);

  useLayoutEffect(() => {
    const node = timelineRef.current;
    if (!node) return;
    const measure = () => setTimelineWidth(node.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!manageClock || !state.playing) return;
    const timer = window.setInterval(() => dispatch({ type: 'TICK', delta: 0.1 }), 100);
    return () => window.clearInterval(timer);
  }, [state.playing, manageClock, dispatch]);

  useEffect(() => {
    if (!manageClock || state.exportJob.status !== 'running') return;
    const timer = window.setInterval(() => dispatch({ type: 'EXPORT_TICK', delta: 3 }), 240);
    return () => window.clearInterval(timer);
  }, [state.exportJob.status, manageClock, dispatch]);

  useEffect(() => {
    const operation = state.project.operation;
    if (!manageClock || !development || !operation) return;
    const timer = window.setTimeout(
      () => dispatch({ type: 'PROJECT_OPERATION_COMPLETE', id: operation.id }),
      450,
    );
    return () => window.clearTimeout(timer);
  }, [development, state.project.operation, manageClock, dispatch]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const modifier = event.ctrlKey || event.metaKey;
      if (
        !event.defaultPrevented &&
        rootRef.current?.contains(target) &&
        !target.closest('[role="dialog"]') &&
        modifier &&
        ['n', 'o', 's'].includes(event.key.toLowerCase())
      ) {
        event.preventDefault();
        finishFocusedNumberDraft();
        if (event.key.toLowerCase() === 'n') dispatch({ type: 'PROJECT_REQUEST', action: 'new' });
        else if (event.key.toLowerCase() === 'o')
          dispatch({ type: 'PROJECT_DIALOG', dialog: 'open' });
        else if (event.shiftKey) dispatch({ type: 'PROJECT_DIALOG', dialog: 'save' });
        else dispatch({ type: 'PROJECT_SAVE', name: state.project.name });
        return;
      }
      if (
        event.defaultPrevented ||
        !rootRef.current?.contains(target) ||
        target.closest('input,select,textarea,[contenteditable="true"],[role="dialog"]')
      )
        return;
      if (modifier && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        dispatch({ type: event.shiftKey ? 'REDO' : 'UNDO' });
      } else if (modifier && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        dispatch({ type: 'REDO' });
      } else if (event.code === 'Space') {
        if (target.closest('button') && !target.closest('.editor-clip-content')) return;
        event.preventDefault();
        dispatch({ type: 'PLAY' });
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        dispatch({ type: 'DELETE' });
      } else if (event.key.toLowerCase() === 's' && !modifier) {
        event.preventDefault();
        dispatch({ type: 'SPLIT' });
      } else if (event.key.toLowerCase() === 'k' && !modifier) {
        event.preventDefault();
        dispatch({ type: 'AUTO_KEY', value: !state.autoKey });
      } else if (['i', 'o'].includes(event.key.toLowerCase()) && !modifier) {
        event.preventDefault();
        dispatch({
          type: 'TIME_RANGE',
          edge: event.key.toLowerCase() === 'i' ? 'start' : 'end',
          value: state.playhead,
        });
      } else if (event.key === 'Home') {
        event.preventDefault();
        dispatch({ type: 'SEEK', time: 0 });
      } else if (event.key === 'End') {
        event.preventDefault();
        dispatch({ type: 'SEEK', time: end });
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const delta = (event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? 1 : FRAME);
        if (event.altKey && selectedClip)
          dispatch({ type: 'MOVE', id: selectedClip.id, start: selectedClip.start + delta });
        else dispatch({ type: 'SEEK', time: state.playhead + delta });
      } else if (event.key === 'Escape') {
        setDrag(null);
        dragRef.current = null;
        dispatch({ type: 'CLEAR_SELECTION' });
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        dispatch({ type: 'ZOOM', value: state.zoom * 1.25 });
      } else if (event.key === '-') {
        event.preventDefault();
        dispatch({ type: 'ZOOM', value: state.zoom / 1.25 });
      } else if (event.key === '?') setHelpOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [end, selectedClip, state.playhead, state.zoom, state.autoKey, state.project.name, dispatch]);

  function toggleLeft(panel: EditorState['leftPanel']) {
    dispatch({ type: 'LEFT_PANEL', panel: state.leftPanel === panel ? 'none' : panel });
    if ((rootRef.current?.clientWidth || 1280) < 1200 && !pinned.right)
      dispatch({ type: 'RIGHT_PANEL', panel: 'none' });
  }
  function toggleRight(panel: EditorState['rightPanel']) {
    dispatch({ type: 'RIGHT_PANEL', panel: state.rightPanel === panel ? 'none' : panel });
    if ((rootRef.current?.clientWidth || 1280) < 1200 && !pinned.left)
      dispatch({ type: 'LEFT_PANEL', panel: 'none' });
  }
  function togglePin(side: 'left' | 'right') {
    const width = rootRef.current?.clientWidth || 1264;
    if (width < 1000 && !pinned[side]) return;
    setPinned((previous) => {
      const next = { ...previous, [side]: !previous[side] };
      if (next.left && next.right && width - 80 - panelWidth.left - panelWidth.right - 16 < 480)
        next[side === 'left' ? 'right' : 'left'] = false;
      return next;
    });
  }
  function resize(event: ReactPointerEvent, kind: 'stage' | 'left' | 'right') {
    event.preventDefault();
    const bounds = rootRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const originX = event.clientX,
      initial = kind === 'stage' ? 0 : panelWidth[kind];
    const logicalWidth = rootRef.current?.clientWidth || bounds.width;
    const pointerScale = logicalWidth / bounds.width;
    const onMove = (move: PointerEvent) => {
      if (kind === 'stage')
        setStageRatio(
          Math.max(0.3, Math.min(0.75, (move.clientY - bounds.top) / (bounds.height - 9))),
        );
      else
        setPanelWidth((previous) => ({
          ...previous,
          [kind]: Math.max(
            240,
            Math.min(
              560,
              logicalWidth * 0.45,
              initial + (move.clientX - originX) * pointerScale * (kind === 'left' ? 1 : -1),
            ),
          ),
        }));
    };
    const endResize = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', endResize);
      window.removeEventListener('pointercancel', endResize);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', endResize);
    window.addEventListener('pointercancel', endResize);
  }
  function seekFromPointer(event: ReactPointerEvent) {
    const body = timelineRef.current;
    if (!body) return;
    const current = interactionRef.current;
    const seek = (clientX: number) => {
      const bounds = body.getBoundingClientRect();
      dispatch({
        type: 'SEEK',
        time: timelineTimeAt(
          clientX,
          {
            left: bounds.left,
            width: bounds.width,
            logicalWidth: body.clientWidth,
            scrollLeft: body.scrollLeft,
          },
          current.scale,
          current.headerWidth,
        ),
      });
    };
    seek(event.clientX);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function finishFocusedNumberDraft() {
    const input = rootRef.current?.querySelector<HTMLInputElement>('.exo-number-field input:focus');
    if (input) {
      // A timeline pointer-down changes selection before the browser's normal blur.
      // Finish this Editor-owned field while its original target callback still owns
      // the draft, then read the committed document before initializing a gesture.
      flushSync(() => input.blur());
    }
    return interactionRef.current;
  }
  function dragStart(
    event: ReactPointerEvent<HTMLButtonElement>,
    clip: EditorClip,
    mode: Drag['mode'],
  ) {
    if (event.button !== 0) return;
    event.stopPropagation();
    const current = finishFocusedNumberDraft().state;
    const canonical = current.document.clips.find((candidate) => candidate.id === clip.id);
    if (!canonical) return;
    dispatch({ type: 'SELECT', id: canonical.id, additive: event.shiftKey });
    if (current.document.tracks.find((t) => t.id === canonical.trackId)?.locked) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const next: Drag = {
      id: canonical.id,
      pointerId: event.pointerId,
      mode,
      originX: event.clientX,
      time: mode === 'end' ? canonical.start + canonical.duration : canonical.start,
      start: canonical.start,
      duration: canonical.duration,
      trackId: canonical.trackId,
      group: canonical.linkedGroup,
      moved: false,
    };
    dragRef.current = next;
    setDrag(next);
  }
  function dragMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const current = dragRef.current;
    if (!current || event.pointerId !== current.pointerId) return;
    let time =
      (current.mode === 'end' ? current.start + current.duration : current.start) +
      ((event.clientX - current.originX) / scale) *
        ((timelineRef.current?.clientWidth || 1) /
          (timelineRef.current?.getBoundingClientRect().width || 1));
    if (state.snapping) {
      const candidates = [
        0,
        state.playhead,
        ...state.document.clips
          .filter((c) => c.linkedGroup !== current.group)
          .flatMap((c) => [c.start, c.start + c.duration]),
      ];
      const closest = candidates.sort((a, b) => Math.abs(a - time) - Math.abs(b - time))[0];
      if (Math.abs(closest - time) * scale < 7) time = closest;
    }
    const row = document
      .elementsFromPoint(event.clientX, event.clientY)
      .find((el) => (el as HTMLElement).dataset.editorTrack) as HTMLElement | undefined;
    const next = {
      ...current,
      time: Math.max(0, time),
      trackId: row?.dataset.editorTrack || current.trackId,
      moved: current.moved || Math.abs(event.clientX - current.originX) > 3,
    };
    dragRef.current = next;
    setDrag(next);
  }
  function dragEnd(event: ReactPointerEvent<HTMLButtonElement>, cancel = false) {
    const current = dragRef.current;
    if (!current || event.pointerId !== current.pointerId) return;
    if (!cancel && current.moved)
      dispatch(
        current.mode === 'move'
          ? { type: 'MOVE', id: current.id, start: current.time, trackId: current.trackId }
          : { type: 'TRIM', id: current.id, edge: current.mode, time: current.time },
      );
    setDrag(null);
    dragRef.current = null;
  }
  function displayedClip(clip: EditorClip): EditorClip {
    if (
      !drag ||
      !drag.moved ||
      !(clip.id === drag.id || (state.linked && clip.linkedGroup === drag.group))
    )
      return clip;
    const action =
      drag.mode === 'move'
        ? { type: 'MOVE' as const, id: drag.id, start: drag.time, trackId: drag.trackId }
        : { type: 'TRIM' as const, id: drag.id, edge: drag.mode, time: drag.time };
    return editorReducer(state, action).document.clips.find((c) => c.id === clip.id) || clip;
  }

  function panel(
    side: 'left' | 'right',
    title: string,
    icon: string,
    children: ReactNode,
    showHeader = true,
  ) {
    return (
      <Editable
        id={`editor.panel.${side}`}
        name={title}
        source={`${SOURCE}EditSidePanel.qml`}
        layout="flex"
        container
        className={`editor-side-panel editor-side-panel-${side}`}
        style={{ width: panelWidth[side] }}
      >
        {showHeader && (
          <Editable
            id={`editor.panel.${side}.header`}
            name={`${title} header`}
            layout="flex"
            source={`${SOURCE}EditSidePanel.qml`}
            className="editor-panel-header"
          >
            <Icon name={icon} size={16} />
            <h2>{title}</h2>
            <IconButton
              icon="pin"
              label={pinned[side] ? text('Lösen', 'Unpin') : text('Anheften', 'Pin')}
              selected={pinned[side]}
              onClick={() => togglePin(side)}
              disabled={!pinned[side] && (rootRef.current?.clientWidth || 1280) < 1000}
            />
            <IconButton
              icon="close"
              label={t('close')}
              onClick={() =>
                dispatch(
                  side === 'left'
                    ? { type: 'LEFT_PANEL', panel: 'none' }
                    : { type: 'RIGHT_PANEL', panel: 'none' },
                )
              }
            />
          </Editable>
        )}
        <div className={`editor-panel-body${showHeader ? '' : ' editor-panel-body-native'}`}>
          {children}
        </div>
        <div
          className={`editor-panel-resizer editor-panel-resizer-${side}`}
          role="separator"
          tabIndex={0}
          aria-label={text('Seitenleiste skalieren', 'Resize side panel')}
          aria-orientation="vertical"
          aria-valuenow={panelWidth[side]}
          aria-valuemin={240}
          aria-valuemax={560}
          onPointerDown={(event) => resize(event, side)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              setPanelWidth((previous) => ({
                ...previous,
                [side]: Math.max(
                  240,
                  Math.min(
                    560,
                    previous[side] +
                      (event.key === 'ArrowRight' ? 10 : -10) * (side === 'left' ? 1 : -1),
                  ),
                ),
              }));
            }
          }}
        />
      </Editable>
    );
  }

  const inspector = (
    <Editable
      id="editor.inspector"
      name="Clip inspector"
      source={`${SOURCE}EditInspector.qml`}
      layout="flow"
      container
      className="editor-inspector"
    >
      {selectedJunction ? (
        <>
          <h3>{text('Übergang', 'Junction')}</h3>
          <p className="editor-secondary">
            {selectedJunction.kind === 'crossfade'
              ? text('Überblendung', 'Crossfade')
              : text('Harter Schnitt', 'Hard cut')}
          </p>
          <JunctionFields
            junction={selectedJunction}
            audio={
              state.document.tracks.find((t) => t.id === selectedJunction.trackId)?.kind === 'audio'
            }
            locked={junctionLocked(selectedJunction)}
            dispatch={dispatch}
            placement="inspector"
          />
          <Button
            size="compact"
            onClick={() =>
              dispatch({ type: 'JUNCTION_SELECT', id: selectedJunction.id, open: true })
            }
          >
            {text('Übergang bearbeiten', 'Adjust junction')}
          </Button>
        </>
      ) : selectedClip ? (
        <>
          <h3>{selected.length > 1 ? 'Clips' : 'Clip'}</h3>
          <p className="editor-secondary">
            {selected.length > 1
              ? text(`${selected.length} ausgewählte Clips`, `${selected.length} selected clips`)
              : selectedClip.name}
          </p>
          {selected.length > 1 && (
            <p className="editor-secondary">
              {
                selected.filter(
                  (c) => state.document.tracks.find((t) => t.id === c.trackId)?.kind === 'audio',
                ).length
              }{' '}
              Audio,{' '}
              {
                selected.filter(
                  (c) => state.document.tracks.find((t) => t.id === c.trackId)?.kind === 'video',
                ).length
              }{' '}
              Video;{' '}
              {text(
                `${selected.length} Ziele mit bearbeitbarer Zeit`,
                `${selected.length} editable timing targets`,
              )}
            </p>
          )}
          <p className="editor-secondary">
            {t('duration')}:{' '}
            {selected.length > 1
              ? Math.round(selectedClip.duration * 1000) / 1000
              : timecode(selectedClip.duration)}
          </p>
          {selected.length > 1 && selectedAudio.length > 0 && (
            <p className="editor-secondary">
              {text('Verstärkung', 'Gain')}: {selectedAudio[0].gain} dB (
              {text(
                `${selectedAudio.length} kompatible Ziele`,
                `${selectedAudio.length} compatible targets`,
              )}
              )
            </p>
          )}
          {selectedClip.missing && (
            <Notice title={text('Quelle nicht gefunden', 'Source not found')}>
              <Button
                size="compact"
                onClick={() => dispatch({ type: 'RELINK', sourceId: selectedClip.sourceId })}
              >
                {text('Quelle neu verbinden', 'Relink source')}
              </Button>
            </Notice>
          )}
          {!canEdit && (
            <Notice title={text('Spur gesperrt', 'Track locked')}>
              {text(
                'Entsperre die Spur, um den Clip zu bearbeiten.',
                'Unlock the track to edit this clip.',
              )}
            </Notice>
          )}
          {selected.length === 1 &&
            state.document.tracks.find((track) => track.id === selectedClip.trackId)?.kind ===
              'video' && (
              <EditorVideoProperties
                clip={selectedClip}
                state={state}
                dispatch={dispatch}
                disabled={!canEdit}
                onDraftChange={setNumericDraftPending}
              />
            )}
          {selectedAudio.length > 0 && (
            <NumberField
              key={`gain:${selectedAudio
                .map((clip) => clip.id)
                .sort()
                .join(':')}`}
              onDraftChange={setNumericDraftPending}
              label={
                selected.length > 1
                  ? text(
                      `Audioverstärkung (${selectedAudio.length} Clips)`,
                      `Audio gain (${selectedAudio.length} clips)`,
                    )
                  : text('Audioverstärkung (dB)', 'Audio gain (dB)')
              }
              value={
                (
                  selected.find(
                    (c) => state.document.tracks.find((t) => t.id === c.trackId)?.kind === 'audio',
                  ) || selectedClip
                ).gain
              }
              min={-60}
              max={24}
              step={0.5}
              disabled={!canEdit}
              onChange={(value) =>
                dispatch({
                  type: 'CLIP_PROPERTY',
                  id: (
                    selected.find(
                      (c) =>
                        state.document.tracks.find((t) => t.id === c.trackId)?.kind === 'audio',
                    ) || selectedClip
                  ).id,
                  field: 'gain',
                  value,
                })
              }
            />
          )}
          {selected.length === 1 && selectedAudio.length === 1 && (
            <EditorGainEnvelope
              key={selectedClip.id}
              clip={selectedClip}
              state={state}
              dispatch={dispatch}
              disabled={!canEdit}
              onDraftChange={setNumericDraftPending}
            />
          )}
          {selected.length === 1 && (
            <>
              <button
                className="editor-section-toggle"
                type="button"
                aria-expanded={timingOpen}
                onClick={() => setTimingOpen(!timingOpen)}
              >
                {text('Timing', 'Timing')}
                <span>{timingOpen ? '−' : '+'}</span>
              </button>
              {timingOpen && (
                <div className="editor-timing-fields">
                  <NumberField
                    key={`start:${selectedClip.id}:${state.linked ? selectedClip.linkedGroup : 'single'}`}
                    label={text('Start (s)', 'Start (s)')}
                    onDraftChange={setNumericDraftPending}
                    value={Math.round(selectedClip.start * 1000) / 1000}
                    min={0}
                    step={FRAME}
                    disabled={!canEdit}
                    onChange={(value) =>
                      dispatch({ type: 'MOVE', id: selectedClip.id, start: value })
                    }
                  />
                  <NumberField
                    key={`duration:${selectedClip.id}:${state.linked ? selectedClip.linkedGroup : 'single'}`}
                    label={text('Dauer (s)', 'Duration (s)')}
                    onDraftChange={setNumericDraftPending}
                    value={Math.round(selectedClip.duration * 1000) / 1000}
                    min={FRAME}
                    step={FRAME}
                    disabled={!canEdit}
                    onChange={(value) =>
                      dispatch({
                        type: 'TRIM',
                        id: selectedClip.id,
                        edge: 'end',
                        time: selectedClip.start + value,
                      })
                    }
                  />
                  <EditorClipFades
                    clip={selectedClip}
                    dispatch={dispatch}
                    disabled={!canEdit}
                    onDraftChange={setNumericDraftPending}
                  />
                  <p className="editor-secondary">
                    {text('Quellbereich', 'Source range')}: {timecode(selectedClip.sourceIn)} —{' '}
                    {timecode(selectedClip.sourceIn + selectedClip.duration)}
                  </p>
                </div>
              )}
              <Button
                size="compact"
                disabled={!canSplit}
                onClick={() => dispatch({ type: 'SPLIT' })}
              >
                {text('An Abspielposition teilen', 'Split at playhead')}
              </Button>
              <Button
                size="compact"
                disabled={!canCreateCrossfade(state, selectedClip.id)}
                onClick={() => dispatch({ type: 'JUNCTION_CREATE', outgoing: selectedClip.id })}
              >
                {text('Zum nächsten Clip überblenden', 'Crossfade to next clip')}
              </Button>
            </>
          )}
        </>
      ) : state.selectedGap ? (
        <div className="editor-range-fields">
          <h3>{text('Lücke', 'Gap')}</h3>
          <p className="editor-secondary">
            {timecode(state.selectedGap.start)} — {timecode(state.selectedGap.end)}
          </p>
          <Button
            size="compact"
            onClick={() => dispatch({ type: 'GAP_CLOSE' })}
            disabled={state.document.tracks.some((track) => track.locked)}
          >
            {text('Lücke schließen', 'Close Gap')}
          </Button>
        </div>
      ) : state.timeRange ? (
        <EditorRangeInspector
          state={state}
          dispatch={dispatch}
          onDraftChange={setNumericDraftPending}
        />
      ) : (
        <div className="editor-panel-empty">
          <Icon name="pointer" size={28} />
          <h3>{text('Auswahl', 'Selection')}</h3>
          <p>
            {text(
              'Wähle einen Clip in der Timeline aus, um seine Eigenschaften zu bearbeiten.',
              'Select a clip in the timeline to edit its properties.',
            )}
          </p>
        </div>
      )}
    </Editable>
  );

  return (
    <Editable
      id="editor.workspace"
      name="Editor workspace"
      source={`${SOURCE}EditPage.qml`}
      layout="grid"
      container
      className={`editor-root${development ? ' editor-development' : ''}`}
      style={{ '--editor-track-header': `${headerWidth}px` } as CSSProperties}
    >
      <div
        ref={rootRef}
        className="editor-zones"
        tabIndex={-1}
        style={{
          gridTemplateRows: `minmax(170px, ${stageRatio}fr) 9px minmax(220px, ${1 - stageRatio}fr)`,
        }}
      >
        <Editable
          id="editor.stage"
          name="Preview stage"
          source={`${SOURCE}EditPlayer.qml`}
          layout="grid"
          container
          className="editor-stage"
        >
          <Editable
            id="editor.rail.left"
            name="Project and media rail"
            source={`${SOURCE}EditPage.qml`}
            layout="flex"
            className="editor-rail editor-rail-left"
          >
            <EditorProjectAccess state={state} dispatch={dispatch} />
            <IconButton
              icon="folder"
              label={t('media')}
              selected={state.leftPanel === 'media'}
              onClick={() => toggleLeft('media')}
            />
          </Editable>
          <Editable
            id="editor.viewer"
            name="Media viewer"
            source={`${SOURCE}EditPlayer.qml`}
            layout="free"
            className="editor-viewer"
            style={{
              marginLeft: pinnedLeft && state.leftPanel !== 'none' ? panelWidth.left + 8 : 0,
              marginRight: pinnedRight && state.rightPanel !== 'none' ? panelWidth.right + 8 : 0,
            }}
          >
            {end ? (
              isMissing ? (
                <div className="editor-viewer-empty">
                  <Icon name="preview-broken" size={42} />
                  <h2>{text('Medien nicht verfügbar', 'Media unavailable')}</h2>
                  <p>{previewClip?.name}</p>
                  <Button
                    onClick={() => dispatch({ type: 'RELINK', sourceId: previewClip?.sourceId })}
                  >
                    {text('Quelle neu verbinden', 'Relink source')}
                  </Button>
                </div>
              ) : development && previewLayers.length ? (
                previewLayers.map((clip) => {
                  const junction = state.document.junctions.find(
                    (item) =>
                      item.trackId === clip.trackId &&
                      state.playhead >= item.start &&
                      state.playhead < item.end,
                  );
                  const junctionOpacity = junction
                    ? junctionGains(junction, state.playhead)[
                        junction.incoming === clip.id ? 'incoming' : 'outgoing'
                      ]
                    : 1;
                  return (
                    <div
                      key={clip.id}
                      className="editor-preview-frame editor-preview-layer"
                      data-editor-preview-layer={clip.id}
                      style={{
                        opacity:
                          (editorClipValue(clip, 'opacity', state.playhead) / 100) *
                          junctionOpacity,
                        transform: `translate(${editorClipValue(clip, 'x', state.playhead) / 19.2}%,${editorClipValue(clip, 'y', state.playhead) / 10.8}%) scale(${editorClipValue(clip, 'scale', state.playhead) / 100}) rotate(${editorClipValue(clip, 'rotation', state.playhead)}deg)`,
                      }}
                    >
                      <RidgeScene time={clip.sourceIn + state.playhead - clip.start} />
                    </div>
                  );
                })
              ) : previewClip ? (
                <>
                  <div
                    className="editor-preview-frame"
                    style={{
                      opacity: editorClipValue(previewClip, 'opacity', state.playhead) / 100,
                      transform: `translate(${editorClipValue(previewClip, 'x', state.playhead) / 19.2}%,${editorClipValue(previewClip, 'y', state.playhead) / 10.8}%) scale(${editorClipValue(previewClip, 'scale', state.playhead) / 100}) rotate(${editorClipValue(previewClip, 'rotation', state.playhead)}deg)`,
                    }}
                  >
                    <RidgeScene time={previewClip.sourceIn + state.playhead - previewClip.start} />
                  </div>
                  {previewIncoming && previewJunction && (
                    <div
                      className="editor-preview-frame editor-preview-transition"
                      style={{
                        opacity:
                          (junctionGains(previewJunction, state.playhead).incoming *
                            previewIncoming.opacity) /
                          100,
                        transform: `translate(${previewIncoming.x / 19.2}%,${previewIncoming.y / 10.8}%) scale(${previewIncoming.scale / 100}) rotate(${previewIncoming.rotation}deg)`,
                      }}
                    >
                      <RidgeScene
                        time={previewIncoming.sourceIn + state.playhead - previewIncoming.start}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="editor-no-frame" />
              )
            ) : (
              <div className="editor-viewer-empty">
                <Icon name="layers" size={36} />
                <h2>{text('Dein nächster Schnitt beginnt hier', 'Your next edit starts here')}</h2>
                <p>
                  {text(
                    'Füge eine Aufnahme zur Timeline hinzu.',
                    'Add a recording to the timeline.',
                  )}
                </p>
                <Button onClick={() => dispatch({ type: 'ADD_MEDIA' })}>
                  {text('Beispielaufnahme hinzufügen', 'Add sample recording')}
                </Button>
              </div>
            )}
            {state.previewStatus !== 'ready' && (
              <div
                className={`editor-preview-notice ${state.previewStatus === 'degraded' ? 'is-degraded' : ''}`}
                role="status"
              >
                <Icon
                  name={
                    state.previewStatus === 'failed'
                      ? 'preview-broken'
                      : state.previewStatus === 'degraded'
                        ? 'warning'
                        : 'refresh'
                  }
                  size={state.previewStatus === 'degraded' ? 18 : 32}
                />
                <strong>
                  {state.previewStatus === 'opening'
                    ? text('Vorschau wird geöffnet…', 'Opening preview…')
                    : state.previewStatus === 'buffering'
                      ? text('Vorschau wird gepuffert…', 'Buffering preview…')
                      : state.previewStatus === 'degraded'
                        ? text('Eingeschränkte Vorschau', 'Preview is degraded')
                        : text(
                            'Vorschau konnte nicht geöffnet werden',
                            'Preview could not be opened',
                          )}
                </strong>
                {state.previewStatus !== 'degraded' && (
                  <p>
                    {text(
                      'Der Vorschauzustand ist ein deterministisches Beispiel.',
                      'This preview state is a deterministic fixture.',
                    )}
                  </p>
                )}
                <Button size="compact" onClick={() => dispatch({ type: 'PREVIEW_RETRY' })}>
                  {state.previewStatus === 'failed'
                    ? text('Erneut versuchen', 'Try again')
                    : text('Vorschau fortsetzen', 'Resume preview')}
                </Button>
              </div>
            )}
            {!previewClip &&
              end > 0 &&
              state.document.sources.some((source) => source.audioStreams.length > 0) && (
                <Button
                  className="editor-source-audio-access"
                  size="compact"
                  onClick={() => {
                    const source = state.document.sources.find(
                      (item) => item.audioStreams.length > 0,
                    );
                    if (source) dispatch({ type: 'SOURCE_CHOICE_OPEN', sourceId: source.id });
                  }}
                >
                  {text('Quellaudio wählen', 'Choose source audio')}
                </Button>
              )}
            {state.playing && (
              <span className="editor-preview-status">
                <i />
                {text('Wiedergabe', 'Playing')}
              </span>
            )}
          </Editable>
          <Editable
            id="editor.rail.right"
            name="Inspector, mix and export rail"
            source={`${SOURCE}EditPage.qml`}
            layout="flex"
            className="editor-rail editor-rail-right"
          >
            <IconButton
              icon="info"
              label={t('inspector')}
              selected={state.rightPanel === 'details'}
              onClick={() => toggleRight('details')}
            />
            <IconButton
              icon="mixer"
              label={text('Mischpult', 'Mix')}
              selected={state.rightPanel === 'mix'}
              onClick={() => toggleRight('mix')}
            />
            <IconButton
              icon="send"
              label={t('export')}
              selected={state.rightPanel === 'export'}
              onClick={() => toggleRight('export')}
            />
          </Editable>
          {state.leftPanel !== 'none' &&
            panel(
              'left',
              t('media'),
              'folder',
              <EditorSourceBrowser
                state={state}
                dispatch={dispatch}
                pinned={pinned.left}
                canPin={(rootRef.current?.clientWidth || 1280) >= 1000}
                onPin={() => togglePin('left')}
                onClose={() => dispatch({ type: 'LEFT_PANEL', panel: 'none' })}
              />,
              false,
            )}
          {state.rightPanel === 'details' && panel('right', t('inspector'), 'info', inspector)}
          {state.rightPanel === 'export' &&
            panel(
              'right',
              t('export'),
              'send',
              <EditorExportPanel state={state} dispatch={dispatch} />,
            )}
          {state.rightPanel === 'mix' &&
            panel(
              'right',
              text('Mischpult', 'Mix'),
              'mixer',
              <EditorMixPanel
                state={state}
                dispatch={dispatch}
                onDraftChange={setNumericDraftPending}
              />,
            )}
        </Editable>
        <div
          className="editor-stage-resizer"
          role="separator"
          tabIndex={0}
          aria-label={text('Vorschau und Timeline skalieren', 'Resize preview and timeline')}
          aria-orientation="horizontal"
          aria-valuenow={Math.round(stageRatio * 100)}
          aria-valuemin={30}
          aria-valuemax={75}
          onPointerDown={(event) => resize(event, 'stage')}
          onKeyDown={(event) => {
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault();
              setStageRatio((value) =>
                Math.max(0.3, Math.min(0.75, value + (event.key === 'ArrowDown' ? 0.025 : -0.025))),
              );
            }
          }}
        />
        <Editable
          id="editor.timeline"
          name="Timeline"
          source={`${SOURCE}EditTimeline.qml`}
          layout="flex"
          container
          className="editor-timeline"
        >
          <Editable
            id="editor.toolbar"
            name="Timeline toolbar"
            source={`${SOURCE}EditPage.qml`}
            layout="flex"
            container
            className="editor-toolbar"
          >
            <Editable
              id="editor.toolbar.edit"
              name="Edit actions"
              source={`${SOURCE}EditActionButton.qml`}
              layout="flex"
              className="editor-tool-group"
            >
              <IconButton
                icon="undo"
                label={`${t('undo')} (Ctrl+Z)`}
                disabled={!state.past.length && !numericDraftPending}
                onClick={() => dispatch({ type: 'UNDO' })}
              />
              <IconButton
                icon="redo"
                label={`${t('redo')} (Ctrl+Shift+Z)`}
                disabled={!state.future.length}
                onClick={() => dispatch({ type: 'REDO' })}
              />
              <IconButton
                icon="scissors"
                label={`${t('split')} (S)`}
                disabled={!canSplit}
                onClick={() => dispatch({ type: 'SPLIT' })}
              />
              <IconButton
                icon="trash"
                label={`${t('delete')} (Delete)`}
                disabled={!canEdit}
                onClick={() => dispatch({ type: 'DELETE', ripple: false })}
              />
              <IconButton
                icon="close-gap"
                label={text('Mit Lückenschluss löschen', 'Ripple delete')}
                disabled={!canEdit}
                onClick={() => dispatch({ type: 'DELETE', ripple: true })}
              />
            </Editable>
            <Editable
              id="editor.transport"
              name="Playback transport"
              source={`${SOURCE}EditPage.qml`}
              layout="flex"
              className="editor-transport"
            >
              <IconButton
                icon="jump-start"
                label={text('Timeline-Anfang (Home)', 'Timeline start (Home)')}
                onClick={() => dispatch({ type: 'SEEK', time: 0 })}
              />
              <IconButton
                icon="step-back"
                label={text('Vorheriges Bild (←)', 'Previous frame (←)')}
                onClick={() => dispatch({ type: 'SEEK', time: state.playhead - FRAME })}
              />
              <IconButton
                icon={state.playing ? 'pause' : 'run'}
                label={state.playing ? t('pause') : `${t('play')} (Space)`}
                disabled={!end}
                onClick={() => dispatch({ type: 'PLAY' })}
              />
              <IconButton
                icon="arrow-right"
                label={text('Nächstes Bild (→)', 'Next frame (→)')}
                onClick={() => dispatch({ type: 'SEEK', time: state.playhead + FRAME })}
              />
              <IconButton
                icon="stop"
                label={t('stop')}
                onClick={() => dispatch({ type: 'STOP' })}
              />
              <IconButton
                icon="repeat"
                label={text('Wiederholung', 'Loop')}
                selected={state.loop}
                onClick={() => dispatch({ type: 'OPTION', key: 'loop', value: !state.loop })}
              />
              <IconButton
                icon="play-range"
                label={text('Von Auswahl abspielen', 'Play from selection')}
                disabled={!selected.length && !state.timeRange}
                onClick={() => {
                  dispatch({
                    type: 'SEEK',
                    time: state.timeRange?.start ?? Math.min(...selected.map((c) => c.start)),
                  });
                  if (!state.playing) dispatch({ type: 'PLAY' });
                }}
              />
              <label className="editor-time-field">
                <span className="editor-sr-only">{t('seek')}</span>
                <input
                  aria-label={text('Abspielposition (mm:ss.mmm)', 'Playhead (mm:ss.mmm)')}
                  value={timeDraft ?? timecode(state.playhead)}
                  onChange={(event) => setTimeDraft(event.target.value)}
                  onBlur={() => {
                    if (timeDraft !== null) {
                      const parsed = parseTimecode(timeDraft);
                      if (parsed !== null && !cancelTimeDraft.current)
                        dispatch({ type: 'SEEK', time: parsed });
                      setTimeDraft(null);
                    }
                    cancelTimeDraft.current = false;
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur();
                    if (event.key === 'Escape') {
                      cancelTimeDraft.current = true;
                      setTimeDraft(null);
                      event.currentTarget.blur();
                    }
                  }}
                />
              </label>
            </Editable>
            <Editable
              id="editor.toolbar.options"
              name="Timeline interaction options"
              source={`${SOURCE}EditPage.qml`}
              layout="flex"
              className="editor-tool-group editor-options"
            >
              <IconButton
                icon="magnet"
                label={text('Einrasten', 'Snapping')}
                selected={state.snapping}
                onClick={() =>
                  dispatch({ type: 'OPTION', key: 'snapping', value: !state.snapping })
                }
              />
              <IconButton
                icon="close-gap"
                label={text('Lückenschluss', 'Ripple')}
                selected={state.ripple}
                onClick={() => dispatch({ type: 'OPTION', key: 'ripple', value: !state.ripple })}
              />
              <IconButton
                icon="layers"
                label={text('Verknüpfte Auswahl', 'Linked selection')}
                selected={state.linked}
                onClick={() => dispatch({ type: 'OPTION', key: 'linked', value: !state.linked })}
              />
              <IconButton
                icon="split-track"
                label={text('Details anzeigen', 'Show inspector')}
                selected={state.rightPanel === 'details'}
                onClick={() => toggleRight('details')}
              />
              <Menu
                label={text('Weitere Timeline-Aktionen', 'More timeline actions')}
                items={[
                  {
                    label: text('Zum nächsten Clip überblenden', 'Crossfade to next clip'),
                    disabled: !canCreateCrossfade(state, selectedClip?.id),
                    onClick: () =>
                      selectedClip &&
                      dispatch({ type: 'JUNCTION_CREATE', outgoing: selectedClip.id }),
                  },
                  {
                    label: text('Übergang bearbeiten', 'Adjust junction'),
                    disabled: !selectedJunction,
                    onClick: () =>
                      selectedJunction &&
                      dispatch({ type: 'JUNCTION_SELECT', id: selectedJunction.id, open: true }),
                  },
                  {
                    label: text('Videospur hinzufügen', 'Add video track'),
                    icon: 'plus',
                    onClick: () => dispatch({ type: 'TRACK_ADD', kind: 'video' }),
                  },
                  {
                    label: text('Audiospur hinzufügen', 'Add audio track'),
                    icon: 'plus',
                    onClick: () => dispatch({ type: 'TRACK_ADD', kind: 'audio' }),
                  },
                  {
                    label: text('Timeline einpassen', 'Fit timeline'),
                    icon: 'app-window',
                    onClick: () => dispatch({ type: 'ZOOM', value: 1 }),
                  },
                  {
                    label: text('Bereichsbeginn setzen (I)', 'Set range in (I)'),
                    disabled: !end,
                    onClick: () =>
                      dispatch({ type: 'TIME_RANGE', edge: 'start', value: state.playhead }),
                  },
                  {
                    label: text('Bereichsende setzen (O)', 'Set range out (O)'),
                    disabled: !end,
                    onClick: () =>
                      dispatch({ type: 'TIME_RANGE', edge: 'end', value: state.playhead }),
                  },
                  {
                    label: text('Bereich bearbeiten', 'Edit range'),
                    disabled: !state.timeRange,
                    onClick: () => {
                      dispatch({ type: 'CLEAR_SELECTION' });
                      dispatch({ type: 'RIGHT_PANEL', panel: 'details' });
                    },
                  },
                  {
                    label: text('Tastenkürzel', 'Keyboard shortcuts'),
                    icon: 'info',
                    onClick: () => setHelpOpen(true),
                  },
                ]}
              />
              <span className="editor-volume-host">
                <IconButton
                  icon="speaker"
                  label={t('volume')}
                  selected={volumeOpen}
                  onClick={() => dispatch({ type: 'VOLUME_POPUP', open: !volumeOpen })}
                />
                {volumeOpen && (
                  <div className="editor-volume-popover">
                    <Slider label={t('volume')} value={volume} onChange={setVolume} />
                  </div>
                )}
              </span>
            </Editable>
          </Editable>
          <Editable
            id="editor.navigator"
            name="Timeline navigator and zoom"
            source={`${SOURCE}EditOverview.qml`}
            layout="flex"
            className="editor-navigator"
          >
            <span className="editor-navigator-label" />
            <div
              className="editor-overview"
              role="slider"
              tabIndex={0}
              aria-label={text('Timeline-Übersicht', 'Timeline overview')}
              aria-valuenow={Math.round(state.playhead * 100) / 100}
              aria-valuemin={0}
              aria-valuemax={end}
              onPointerDown={(event) => {
                const bounds = event.currentTarget.getBoundingClientRect();
                dispatch({
                  type: 'SEEK',
                  time: ((event.clientX - bounds.left) / bounds.width) * duration,
                });
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                  event.preventDefault();
                  dispatch({
                    type: 'SEEK',
                    time: state.playhead + (event.key === 'ArrowRight' ? 5 : -5),
                  });
                }
              }}
            >
              <span
                className="editor-overview-range"
                style={{ width: `${Math.min(100, 100 / state.zoom)}%` }}
              />
              {state.document.clips
                .filter(
                  (c) => c.trackId === state.document.tracks.find((t) => t.kind === 'video')?.id,
                )
                .map((clip) => (
                  <i
                    key={clip.id}
                    style={{
                      left: `${(clip.start / duration) * 100}%`,
                      width: `${(clip.duration / duration) * 100}%`,
                    }}
                  />
                ))}
              <b style={{ left: `${(state.playhead / duration) * 100}%` }} />
            </div>
            <IconButton
              icon="minus"
              label={text('Verkleinern', 'Zoom out')}
              onClick={() => dispatch({ type: 'ZOOM', value: state.zoom / 1.25 })}
            />
            <input
              type="range"
              className="editor-zoom-slider"
              aria-label={text('Timeline-Zoom', 'Timeline zoom')}
              min={0.5}
              max={8}
              step={0.1}
              value={state.zoom}
              onChange={(event) => dispatch({ type: 'ZOOM', value: Number(event.target.value) })}
            />
            <IconButton
              icon="plus"
              label={text('Vergrößern', 'Zoom in')}
              onClick={() => dispatch({ type: 'ZOOM', value: state.zoom * 1.25 })}
            />
            <IconButton
              icon="app-window"
              label={t('fit')}
              onClick={() => dispatch({ type: 'ZOOM', value: 1 })}
            />
          </Editable>
          <div
            ref={timelineRef}
            className="editor-timeline-scroll"
            role="region"
            tabIndex={0}
            aria-label={text('Timeline-Spuren', 'Timeline tracks')}
          >
            <div
              className="editor-timeline-content"
              style={{
                width: contentWidth,
                minHeight:
                  26 +
                  state.document.tracks.reduce(
                    (height, track) =>
                      height + (track.collapsed ? 28 : track.kind === 'video' ? 64 : 44),
                    0,
                  ),
              }}
            >
              <Editable
                id="editor.ruler"
                name="Timeline ruler"
                source={`${SOURCE}EditTimelineRuler.qml`}
                layout="free"
                className="editor-ruler"
              >
                {state.timeRange && (
                  <div
                    className="editor-range-band"
                    style={{
                      left: headerWidth + state.timeRange.start * scale,
                      width: (state.timeRange.end - state.timeRange.start) * scale,
                    }}
                  >
                    <span>I</span>
                    <span>O</span>
                  </div>
                )}
                <div className="editor-ruler-corner" />
                <div
                  className="editor-ruler-times"
                  style={{ left: headerWidth }}
                  role="slider"
                  tabIndex={0}
                  aria-label={t('seek')}
                  aria-valuenow={Math.round(state.playhead * 1000) / 1000}
                  aria-valuemin={0}
                  aria-valuemax={end}
                  onPointerDown={seekFromPointer}
                  onPointerMove={(event) => {
                    if (
                      event.buttons === 1 &&
                      event.currentTarget.hasPointerCapture(event.pointerId)
                    )
                      seekFromPointer(event);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                      event.preventDefault();
                      dispatch({
                        type: 'SEEK',
                        time: state.playhead + (event.key === 'ArrowRight' ? FRAME : -FRAME),
                      });
                    }
                  }}
                >
                  {Array.from(
                    { length: Math.ceil(duration / (state.zoom > 3 ? 5 : 15)) + 1 },
                    (_, index) => {
                      const value = index * (state.zoom > 3 ? 5 : 15);
                      return (
                        <span key={value} style={{ left: value * scale }}>
                          <i />
                          {timecode(value).slice(0, 5)}
                        </span>
                      );
                    },
                  )}
                </div>
              </Editable>
              {state.document.tracks.map((track, index) => (
                <Editable
                  key={track.id}
                  id={`editor.track.${track.id}`}
                  name={`${track.name} track`}
                  source={`${SOURCE}EditTimeline.qml`}
                  layout="flex"
                  container
                  className={`editor-track editor-track-${track.kind}${track.collapsed ? ' editor-track-collapsed' : ''}`}
                >
                  <Editable
                    id={`editor.track.${track.id}.header`}
                    name={`${track.name} controls`}
                    source={`${SOURCE}EditTimeline.qml`}
                    layout="flex"
                    className="editor-track-header"
                  >
                    <div className="editor-track-title">
                      <button
                        className="editor-track-grip"
                        type="button"
                        aria-label={text(
                          development
                            ? `${track.name} anordnen. Verwende Auf und Ab.`
                            : `${track.name} nach ${index === 0 ? 'unten' : 'oben'} verschieben`,
                          development
                            ? `Reorder ${track.name}. Use Up and Down.`
                            : `Move ${track.name} ${index === 0 ? 'down' : 'up'}`,
                        )}
                        disabled={development && track.locked}
                        onKeyDown={(event) => {
                          if (!development || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
                          event.preventDefault();
                          event.stopPropagation();
                          finishFocusedNumberDraft();
                          dispatch({
                            type: 'TRACK_REORDER',
                            id: track.id,
                            direction: event.key === 'ArrowUp' ? -1 : 1,
                          });
                        }}
                        onClick={() =>
                          !development &&
                          dispatch({
                            type: 'TRACK_REORDER',
                            id: track.id,
                            direction: index === 0 ? 1 : -1,
                          })
                        }
                      >
                        <Icon name="grip" size={12} />
                      </button>
                      <span>{track.name}</span>
                      {(headerWidth < 120 || (development && track.locked && headerWidth < 168)) &&
                        (track.muted || track.solo || track.locked) && (
                          <span className="editor-track-state" aria-hidden="true">
                            {[
                              track.muted ? 'M' : '',
                              track.solo ? 'S' : '',
                              track.locked ? 'L' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          </span>
                        )}
                      <Menu
                        label={`${track.name} ${text('Spuraktionen', 'track actions')}`}
                        items={[
                          {
                            label: track.collapsed
                              ? text('Spur ausklappen', 'Expand track')
                              : text('Spur einklappen', 'Collapse track'),
                            onClick: () => dispatch({ type: 'TRACK_COLLAPSE', id: track.id }),
                          },
                          {
                            label:
                              track.kind === 'video'
                                ? text('Sichtbarkeit umschalten', 'Toggle visibility')
                                : text('Stummschaltung umschalten', 'Toggle mute'),
                            disabled: track.locked,
                            onClick: () =>
                              dispatch({ type: 'TRACK_TOGGLE', id: track.id, field: 'muted' }),
                          },
                          ...(track.kind === 'audio'
                            ? [
                                {
                                  label: text('Solo umschalten', 'Toggle solo'),
                                  onClick: () =>
                                    dispatch({ type: 'TRACK_TOGGLE', id: track.id, field: 'solo' }),
                                },
                              ]
                            : []),
                          {
                            label: text('Sperre umschalten', 'Toggle lock'),
                            onClick: () =>
                              dispatch({ type: 'TRACK_TOGGLE', id: track.id, field: 'locked' }),
                          },
                          {
                            label: text('Spur nach oben', 'Move track up'),
                            disabled: development
                              ? !canReorderEditorTrack(state, track.id, -1)
                              : index === 0,
                            onClick: () =>
                              dispatch({ type: 'TRACK_REORDER', id: track.id, direction: -1 }),
                          },
                          {
                            label: text('Spur nach unten', 'Move track down'),
                            disabled: development
                              ? !canReorderEditorTrack(state, track.id, 1)
                              : index === state.document.tracks.length - 1,
                            onClick: () =>
                              dispatch({ type: 'TRACK_REORDER', id: track.id, direction: 1 }),
                          },
                          ...(development
                            ? [
                                {
                                  label: text('Spur löschen', 'Delete track'),
                                  disabled: track.locked,
                                  onClick: () => {
                                    finishFocusedNumberDraft();
                                    dispatch({ type: 'TRACK_DELETE_REQUEST', id: track.id });
                                  },
                                },
                              ]
                            : []),
                        ]}
                      />
                    </div>
                    {headerWidth >= 120 && (
                      <div className="editor-track-actions">
                        {track.kind === 'video' ? (
                          <IconButton
                            icon={track.muted ? 'eye-closed' : 'eye'}
                            label={text(`${track.name} Sichtbarkeit`, `${track.name} visibility`)}
                            selected={!track.muted}
                            disabled={track.locked}
                            onClick={() =>
                              dispatch({ type: 'TRACK_TOGGLE', id: track.id, field: 'muted' })
                            }
                          />
                        ) : (
                          <>
                            <button
                              type="button"
                              aria-label={`${track.name} ${text('stumm', 'mute')}`}
                              aria-pressed={track.muted}
                              disabled={track.locked}
                              onClick={() =>
                                dispatch({ type: 'TRACK_TOGGLE', id: track.id, field: 'muted' })
                              }
                            >
                              M
                            </button>
                            <button
                              type="button"
                              aria-label={`${track.name} Solo`}
                              aria-pressed={track.solo}
                              onClick={() =>
                                dispatch({ type: 'TRACK_TOGGLE', id: track.id, field: 'solo' })
                              }
                            >
                              S
                            </button>
                          </>
                        )}
                        <IconButton
                          icon={track.locked ? 'lock' : 'unlock'}
                          label={text(`${track.name} sperren`, `${track.name} lock`)}
                          selected={track.locked}
                          onClick={() =>
                            dispatch({ type: 'TRACK_TOGGLE', id: track.id, field: 'locked' })
                          }
                        />
                      </div>
                    )}
                  </Editable>
                  <Editable
                    id={`editor.track.${track.id}.lane`}
                    name={`${track.name} clip lane`}
                    source={`${SOURCE}EditTimeline.qml`}
                    layout="free"
                    container
                    className="editor-track-lane"
                    style={{ width: contentWidth - headerWidth }}
                  >
                    <div
                      className="editor-track-drop-area"
                      data-editor-track={track.id}
                      onDragOver={(event) => {
                        if (event.dataTransfer.types.includes('application/x-exosnap-source'))
                          event.preventDefault();
                      }}
                      onDrop={(event) => {
                        const sourceId = event.dataTransfer.getData('application/x-exosnap-source');
                        if (!state.document.sources.some((source) => source.id === sourceId))
                          return;
                        event.preventDefault();
                        const body = timelineRef.current;
                        if (!body) return;
                        const bounds = body.getBoundingClientRect();
                        dispatch({
                          type: 'ADD_MEDIA',
                          sourceId,
                          at: timelineTimeAt(
                            event.clientX,
                            {
                              left: bounds.left,
                              width: bounds.width,
                              logicalWidth: body.clientWidth,
                              scrollLeft: body.scrollLeft,
                            },
                            scale,
                            headerWidth,
                          ),
                        });
                      }}
                      onPointerDown={(event) => {
                        if (event.target === event.currentTarget) {
                          finishFocusedNumberDraft();
                          dispatch({ type: 'CLEAR_SELECTION' });
                          seekFromPointer(event);
                        }
                      }}
                    >
                      {state.document.clips
                        .filter((clip) => clip.trackId === track.id)
                        .sort((a, b) => a.start - b.start)
                        .flatMap((clip, index, clips) => {
                          const gapStart = index
                            ? clips[index - 1].start + clips[index - 1].duration
                            : 0;
                          return clip.start - gapStart > FRAME ? (
                            <button
                              key={`gap-${clip.id}`}
                              type="button"
                              className="editor-track-gap"
                              aria-label={text(
                                `Lücke ${timecode(gapStart)} bis ${timecode(clip.start)}`,
                                `Gap ${timecode(gapStart)} to ${timecode(clip.start)}`,
                              )}
                              aria-pressed={
                                state.selectedGap?.trackId === track.id &&
                                state.selectedGap.start === gapStart
                              }
                              style={{
                                left: gapStart * scale,
                                width: (clip.start - gapStart) * scale,
                              }}
                              onClick={() =>
                                dispatch({
                                  type: 'GAP_SELECT',
                                  start: gapStart,
                                  end: clip.start,
                                  trackId: track.id,
                                })
                              }
                            />
                          ) : (
                            []
                          );
                        })}
                      {state.document.clips
                        .filter((c) => displayedClip(c).trackId === track.id)
                        .map((sourceClip) => {
                          const clip = displayedClip(sourceClip);
                          const isSelected = state.selection.includes(clip.id);
                          return (
                            <Editable
                              key={clip.id}
                              id={`editor.clip.${clip.id}`}
                              name={clip.name}
                              source={`${SOURCE}EditTimeline.qml`}
                              layout="free"
                              className={`editor-clip ${isSelected ? 'editor-clip-selected' : ''} ${clip.missing ? 'editor-clip-missing' : ''} ${track.muted ? 'editor-clip-muted' : ''}`}
                              style={{
                                left: clip.start * scale,
                                width: Math.max(6, clip.duration * scale),
                              }}
                            >
                              <button
                                className="editor-clip-content"
                                type="button"
                                aria-label={`${clip.name}, ${track.name}, ${timecode(clip.start)} — ${timecode(clip.start + clip.duration)}`}
                                aria-pressed={isSelected}
                                onPointerDown={(event) => dragStart(event, sourceClip, 'move')}
                                onPointerMove={dragMove}
                                onPointerUp={(event) => dragEnd(event)}
                                onPointerCancel={(event) => dragEnd(event, true)}
                                onClick={(event) =>
                                  dispatch({
                                    type: 'SELECT',
                                    id: clip.id,
                                    additive: event.shiftKey,
                                  })
                                }
                                onDoubleClick={() => {
                                  dispatch({ type: 'SELECT', id: clip.id });
                                  dispatch({ type: 'RIGHT_PANEL', panel: 'details' });
                                }}
                              >
                                <span className="editor-clip-title">
                                  <Icon
                                    name={
                                      clip.missing
                                        ? 'warning'
                                        : track.kind === 'video'
                                          ? 'app-window'
                                          : 'speaker'
                                    }
                                    size={13}
                                  />
                                  <span>{clip.name}</span>
                                </span>
                                {track.kind === 'video' ? (
                                  <span className="editor-filmstrip" aria-hidden="true">
                                    {Array.from(
                                      {
                                        length: Math.max(
                                          1,
                                          Math.min(18, Math.ceil((clip.duration * scale) / 82)),
                                        ),
                                      },
                                      (_, thumb) => (
                                        <RidgeScene
                                          thumbnail
                                          key={thumb}
                                          time={clip.sourceIn + thumb * 10}
                                        />
                                      ),
                                    )}
                                  </span>
                                ) : (
                                  <Waveform seed={clip.seed} height={20} />
                                )}
                                <EditorClipAutomation clip={clip} audio={track.kind === 'audio'} />
                              </button>
                              <button
                                className="editor-trim-handle editor-trim-start"
                                type="button"
                                aria-label={text(
                                  `${clip.name}: Anfang trimmen`,
                                  `Trim start of ${clip.name}`,
                                )}
                                onPointerDown={(event) => dragStart(event, sourceClip, 'start')}
                                onPointerMove={dragMove}
                                onPointerUp={(event) => dragEnd(event)}
                                onPointerCancel={(event) => dragEnd(event, true)}
                                onKeyDown={(event) => {
                                  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    dispatch({
                                      type: 'TRIM',
                                      id: clip.id,
                                      edge: 'start',
                                      time:
                                        clip.start + (event.key === 'ArrowRight' ? FRAME : -FRAME),
                                    });
                                  }
                                }}
                              />
                              <button
                                className="editor-trim-handle editor-trim-end"
                                type="button"
                                aria-label={text(
                                  `${clip.name}: Ende trimmen`,
                                  `Trim end of ${clip.name}`,
                                )}
                                onPointerDown={(event) => dragStart(event, sourceClip, 'end')}
                                onPointerMove={dragMove}
                                onPointerUp={(event) => dragEnd(event)}
                                onPointerCancel={(event) => dragEnd(event, true)}
                                onKeyDown={(event) => {
                                  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    dispatch({
                                      type: 'TRIM',
                                      id: clip.id,
                                      edge: 'end',
                                      time:
                                        clip.start +
                                        clip.duration +
                                        (event.key === 'ArrowRight' ? FRAME : -FRAME),
                                    });
                                  }
                                }}
                              />
                            </Editable>
                          );
                        })}
                      {state.document.junctions
                        .filter((j) => j.trackId === track.id)
                        .map((junction) => (
                          <Editable
                            key={junction.id}
                            id={`editor.junction.${junction.id}`}
                            name={junction.kind === 'crossfade' ? 'Crossfade' : 'Hard cut'}
                            source={`${SOURCE}EditTimeline.qml`}
                            layout="free"
                            className={`editor-junction${state.selectedJunction === junction.id ? ' is-selected' : ''}`}
                            style={{
                              left: junction.start * scale,
                              width: Math.max(8, (junction.end - junction.start) * scale),
                            }}
                          >
                            <button
                              type="button"
                              className="editor-junction-button"
                              aria-label={
                                junction.kind === 'crossfade'
                                  ? text(
                                      `Überblendung, ${Math.round((junction.end - junction.start) * 1000)} ms. Eingabetaste zum Bearbeiten.`,
                                      `Crossfade, ${Math.round((junction.end - junction.start) * 1000)} ms. Enter to adjust duration.`,
                                    )
                                  : text(
                                      'Harter Schnitt. Eingabetaste zum Bearbeiten.',
                                      'Hard cut. Enter to adjust.',
                                    )
                              }
                              onPointerDown={(event) => event.stopPropagation()}
                              onClick={(event) => {
                                event.stopPropagation();
                                dispatch({ type: 'JUNCTION_SELECT', id: junction.id });
                              }}
                              onDoubleClick={() =>
                                dispatch({ type: 'JUNCTION_SELECT', id: junction.id, open: true })
                              }
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  dispatch({
                                    type: 'JUNCTION_SELECT',
                                    id: junction.id,
                                    open: true,
                                  });
                                }
                                if (event.key === 'Delete') {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  dispatch({ type: 'JUNCTION_CONVERT', id: junction.id });
                                }
                              }}
                            >
                              {junction.kind === 'crossfade' ? (
                                <JunctionCurvePreview
                                  junction={junction}
                                  audio={track.kind === 'audio'}
                                />
                              ) : (
                                <span
                                  className="editor-junction-cut"
                                  style={{
                                    left: `${((junction.cut - junction.start) / (junction.end - junction.start)) * 100}%`,
                                  }}
                                />
                              )}
                              {state.selectedJunction === junction.id && (
                                <span className="editor-junction-label">
                                  {junction.kind === 'crossfade'
                                    ? `${Math.round((junction.end - junction.start) * 1000)} ms`
                                    : text('Schnitt', 'Cut')}
                                </span>
                              )}
                            </button>
                          </Editable>
                        ))}
                    </div>
                  </Editable>
                </Editable>
              ))}
              {!end && (
                <div className="editor-empty-timeline">
                  <Button size="compact" onClick={() => dispatch({ type: 'ADD_MEDIA' })}>
                    {text('Aufnahme zur Timeline hinzufügen', 'Add recording to timeline')}
                  </Button>
                </div>
              )}
              <div
                className="editor-playhead"
                style={{ left: headerWidth + state.playhead * scale }}
              >
                <button
                  type="button"
                  aria-label={text('Abspielposition ziehen', 'Drag playhead')}
                  onPointerDown={seekFromPointer}
                  onPointerMove={(event) => {
                    if (
                      event.buttons === 1 &&
                      event.currentTarget.hasPointerCapture(event.pointerId)
                    )
                      seekFromPointer(event);
                  }}
                />
              </div>
            </div>
          </div>
        </Editable>
        <SourceReplacementDialog state={state} dispatch={dispatch} />
        {development && state.trackDelete && (
          <Dialog
            open
            title={text(
              `Spur ${state.document.tracks.find((track) => track.id === state.trackDelete?.id)?.name ?? ''} löschen?`,
              `Delete track ${state.document.tracks.find((track) => track.id === state.trackDelete?.id)?.name ?? ''}?`,
            )}
            onClose={() => dispatch({ type: 'TRACK_DELETE_CANCEL' })}
            footer={
              <>
                <Button
                  data-dialog-initial-focus="true"
                  onClick={() => dispatch({ type: 'TRACK_DELETE_CANCEL' })}
                >
                  {text('Abbrechen', 'Cancel')}
                </Button>
                {state.trackDelete.reviewedRevision !== state.authoredRevision && (
                  <Button
                    onClick={() =>
                      dispatch({ type: 'TRACK_DELETE_REQUEST', id: state.trackDelete!.id })
                    }
                  >
                    {text('Erneut prüfen', 'Review again')}
                  </Button>
                )}
                <Button
                  tone="destructive"
                  disabled={
                    state.trackDelete.reviewedRevision !== state.authoredRevision ||
                    state.trackDelete.reviewedDocument !== editorDocumentIdentity(state.document)
                  }
                  onClick={() => dispatch({ type: 'TRACK_DELETE_CONFIRM' })}
                >
                  {text('Spur löschen', 'Delete track')}
                </Button>
              </>
            }
          >
            <p>
              {text(
                'Diese Spur und ihren gesamten Timeline-Inhalt entfernen? Quelldateien bleiben erhalten.',
                'Remove this track and all of its timeline content? Source files are kept.',
              )}
            </p>
            {state.trackDelete.reviewedRevision !== state.authoredRevision && (
              <Notice title={text('Timeline wurde geändert', 'Timeline changed')}>
                {text(
                  'Prüfe die aktuellen Inhalte vor dem Löschen erneut.',
                  'Review the current contents again before deleting.',
                )}
              </Notice>
            )}
          </Dialog>
        )}
        <EditorSourceChoice state={state} dispatch={dispatch} />
        <EditorProjectDialogs state={state} dispatch={dispatch} />
        <div className="editor-junction-dialog">
          <Dialog
            open={Boolean(popupJunction)}
            title={
              popupJunction?.kind === 'hard-cut'
                ? text('Harter Schnitt', 'Hard cut')
                : text('Überblendung', 'Crossfade')
            }
            onClose={() => dispatch({ type: 'JUNCTION_CLOSE' })}
          >
            {popupJunction && (
              <JunctionFields
                junction={popupJunction}
                audio={
                  state.document.tracks.find((t) => t.id === popupJunction.trackId)?.kind ===
                  'audio'
                }
                locked={junctionLocked(popupJunction)}
                dispatch={dispatch}
                placement="popup"
              />
            )}
          </Dialog>
        </div>
        <Dialog
          open={helpOpen}
          title={text('Editor-Tastenkürzel', 'Editor keyboard shortcuts')}
          onClose={() => setHelpOpen(false)}
        >
          <dl className="editor-shortcuts">
            {[
              ['Space', text('Wiedergabe / Pause', 'Play / pause')],
              ['← / →', text('Ein Bild zurück / vor', 'Previous / next frame')],
              ['Shift + ← / →', text('Eine Sekunde zurück / vor', 'Seek one second')],
              ['Alt + ← / →', text('Clip verschieben', 'Move selected clip')],
              ['S', text('An Abspielposition teilen', 'Split at playhead')],
              ['I / O', text('Zeitbereich setzen', 'Set time range in / out')],
              ['K', text('Auto-Key umschalten', 'Toggle Auto-Key')],
              [
                'Ctrl + N / O',
                text('Neues Projekt / Projekt öffnen', 'New project / open project'),
              ],
              ['Ctrl + S', text('Projekt speichern', 'Save project')],
              ['Ctrl + Shift + S', text('Projekt speichern unter', 'Save project as')],
              ['Delete', text('Auswahl löschen', 'Delete selection')],
              ['Ctrl + Z', t('undo')],
              ['Ctrl + Shift + Z', t('redo')],
              ['+ / −', text('Timeline-Zoom', 'Timeline zoom')],
            ].map(([key, label]) => (
              <div key={key}>
                <dt>
                  <kbd>{key}</kbd>
                </dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </Dialog>
      </div>
    </Editable>
  );
}
