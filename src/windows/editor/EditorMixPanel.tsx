import { useRef, useState, type Dispatch } from 'react';
import { IconButton, NumberField } from '../../components';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import type { EditorAction, EditorState, EditorTrack } from '../../mocks/editor';

function TrackFader({ track, dispatch }: { track: EditorTrack; dispatch: Dispatch<EditorAction> }) {
  const text = useText();
  const [draft, setDraft] = useState<number | null>(null);
  const cancelled = useRef(false);
  const active = useRef(false);
  const finish = (value: number) => {
    if (!cancelled.current && value !== (track.gain ?? 0))
      dispatch({ type: 'TRACK_GAIN', id: track.id, value });
    setDraft(null);
    active.current = false;
    cancelled.current = false;
  };
  return (
    <input
      className="editor-track-fader"
      aria-label={text(`${track.name} Verstärkung`, `${track.name} gain`)}
      type="range"
      min={-60}
      max={12}
      step={0.1}
      disabled={track.locked}
      value={draft ?? track.gain ?? 0}
      onPointerDown={() => {
        active.current = true;
        cancelled.current = false;
      }}
      onChange={(event) => setDraft(Number(event.currentTarget.value))}
      onPointerUp={(event) => finish(Number(event.currentTarget.value))}
      onPointerCancel={() => {
        cancelled.current = true;
        setDraft(null);
        active.current = false;
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          cancelled.current = true;
          setDraft(null);
        }
      }}
      onKeyUp={(event) => {
        if (
          [
            'ArrowLeft',
            'ArrowRight',
            'ArrowUp',
            'ArrowDown',
            'Home',
            'End',
            'PageUp',
            'PageDown',
          ].includes(event.key)
        )
          finish(Number(event.currentTarget.value));
      }}
      onBlur={(event) => {
        if (draft !== null && !active.current) finish(Number(event.currentTarget.value));
      }}
    />
  );
}

export function EditorMixPanel({
  state,
  dispatch,
  onDraftChange,
}: {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
  onDraftChange?: (pending: boolean) => void;
}) {
  const text = useText();
  const tracks = state.document.tracks.filter((track) => track.kind === 'audio');
  return (
    <Editable
      id="editor.mix"
      name="Audio mixer"
      source="app/quick/ExoSnap/Quick/EditMixPanel.qml"
      layout="flex"
      container
      className="editor-mix-panel"
    >
      {!tracks.length && (
        <p className="editor-secondary">
          {text('Diese Timeline hat keine Audiospuren.', 'This timeline has no audio tracks.')}
        </p>
      )}
      {tracks.map((track) => (
        <Editable
          id={`editor.mix.${track.id}`}
          key={track.id}
          name={`${track.name} mixer`}
          source="app/quick/ExoSnap/Quick/EditMixPanel.qml"
          layout="flex"
          container
          className="editor-mix-channel"
        >
          <div className="editor-mix-heading">
            <h3>{track.name}</h3>
            <IconButton
              icon="speaker"
              label={text(`${track.name} stummschalten`, `Mute ${track.name}`)}
              selected={track.muted}
              disabled={track.locked}
              onClick={() => dispatch({ type: 'TRACK_TOGGLE', id: track.id, field: 'muted' })}
            />
            <IconButton
              icon="dot"
              label={text(
                `${track.name} Solo (nur Monitoring)`,
                `Solo ${track.name} (monitoring only)`,
              )}
              selected={track.solo}
              onClick={() => dispatch({ type: 'TRACK_TOGGLE', id: track.id, field: 'solo' })}
            />
          </div>
          <div className="editor-mix-gain">
            <TrackFader track={track} dispatch={dispatch} />
            <NumberField
              key={track.id}
              label={text(`${track.name} Verstärkung in Dezibel`, `${track.name} gain in decibels`)}
              value={track.gain ?? 0}
              min={-60}
              max={12}
              step={0.1}
              disabled={track.locked}
              onDraftChange={onDraftChange}
              onChange={(value) => dispatch({ type: 'TRACK_GAIN', id: track.id, value })}
            />
          </div>
        </Editable>
      ))}
      {tracks.length > 0 && (
        <p className="editor-secondary">
          {text(
            'Stumm und Verstärkung sind Teil des Schnitts und gelten beim Export. Solo ändert nur das Monitoring.',
            'Mute and gain are part of the edit and apply to export. Solo only changes what you hear.',
          )}
        </p>
      )}
    </Editable>
  );
}
