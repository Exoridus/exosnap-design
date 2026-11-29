import { useState, type Dispatch } from 'react';
import { Button, Checkbox, IconButton, NumberField, Select } from '../../components';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import {
  editorClipValue,
  editorGainAt,
  FRAME,
  timecode,
  type EditorAction,
  type EditorClip,
  type EditorState,
  type VideoProperty,
} from '../../mocks/editor';

const SOURCE = 'app/quick/ExoSnap/Quick/EditInspector.qml';

export function EditorVideoProperties({
  clip,
  state,
  dispatch,
  disabled,
  onDraftChange,
}: {
  clip: EditorClip;
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
  disabled: boolean;
  onDraftChange: (pending: boolean) => void;
}) {
  const text = useText();
  const [expanded, setExpanded] = useState<VideoProperty | null>(null);
  const sourceTime = clip.sourceIn + state.playhead - clip.start;
  const inside = state.playhead >= clip.start && state.playhead < clip.start + clip.duration;
  const fields = [
    ['x', 'Position X', -1920, 1920],
    ['y', 'Position Y', -1080, 1080],
    ['scale', text('Skalierung', 'Scale'), 1, 400],
    ['rotation', text('Drehung', 'Rotation'), -360, 360],
    ['opacity', text('Deckkraft', 'Opacity'), 0, 100],
  ] as const;
  return (
    <>
      <div className="editor-animation-actions">
        <Button
          size="compact"
          selected={state.animationExpanded}
          onClick={() => dispatch({ type: 'ANIMATION_EXPANDED', value: !state.animationExpanded })}
        >
          {state.animationExpanded
            ? text('Animation ausblenden', 'Hide animation')
            : text('Animation', 'Animation')}
        </Button>
        <Button
          size="compact"
          selected={state.autoKey}
          onClick={() => dispatch({ type: 'AUTO_KEY', value: !state.autoKey })}
        >
          Auto-Key (K)
        </Button>
      </div>
      <Editable
        id="editor.inspector.transform"
        name="Clip transform"
        source={SOURCE}
        layout="grid"
        container
        className={`editor-property-grid ${state.animationExpanded ? 'editor-animation-expanded' : ''}`}
      >
        {fields.map(([field, label, min, max]) => {
          const keys = clip.keyframes?.[field] || [];
          const key = keys.find((candidate) => Math.abs(candidate.time - sourceTime) < FRAME / 2);
          return (
            <Editable
              key={field}
              id={`editor.inspector.${field}`}
              name={label}
              source={SOURCE}
              layout="flow"
              className="editor-animation-property"
            >
              <div className="editor-animation-value">
                <NumberField
                  key={`${clip.id}:${field}`}
                  label={label}
                  onDraftChange={onDraftChange}
                  value={Math.round(editorClipValue(clip, field, state.playhead) * 1000) / 1000}
                  min={min}
                  max={max}
                  disabled={disabled}
                  onChange={(value) =>
                    dispatch({ type: 'CLIP_PROPERTY', id: clip.id, field, value })
                  }
                />
                {(state.animationExpanded || keys.length > 0) && (
                  <IconButton
                    icon={key ? 'keyframe-filled' : 'keyframe'}
                    label={
                      key
                        ? text(`Keyframe für ${label} entfernen`, `Remove keyframe for ${label}`)
                        : text(`Keyframe für ${label} hinzufügen`, `Add keyframe for ${label}`)
                    }
                    disabled={disabled || !inside}
                    selected={Boolean(key)}
                    onClick={() => dispatch({ type: 'KEYFRAME_TOGGLE', id: clip.id, field })}
                  />
                )}
              </div>
              {state.animationExpanded && keys.length > 0 && (
                <Button
                  size="compact"
                  onClick={() => setExpanded(expanded === field ? null : field)}
                >
                  {expanded === field
                    ? text(`Keyframes für ${label} ausblenden`, `Hide keyframes for ${label}`)
                    : text(`Keyframes für ${label}`, `Keyframes for ${label}`)}
                </Button>
              )}
              {state.animationExpanded &&
                expanded === field &&
                keys.map((item) => (
                  <div className="editor-keyframe-row" key={item.time}>
                    <Button
                      size="compact"
                      title={text('Zum Keyframe springen', 'Seek to keyframe')}
                      onClick={() =>
                        dispatch({ type: 'SEEK', time: clip.start + item.time - clip.sourceIn })
                      }
                    >
                      {timecode(clip.start + item.time - clip.sourceIn)}
                    </Button>
                    <NumberField
                      key={`${clip.id}:${field}:${item.time}`}
                      label={text(`Keyframe-Wert für ${label}`, `Keyframe value for ${label}`)}
                      value={item.value}
                      min={min}
                      max={max}
                      disabled={disabled}
                      onDraftChange={onDraftChange}
                      onChange={(value) =>
                        dispatch({
                          type: 'KEYFRAME_SET',
                          id: clip.id,
                          field,
                          time: item.time,
                          value,
                        })
                      }
                    />
                  </div>
                ))}
              {state.animationExpanded && key && (
                <Select
                  label={text(
                    `Keyframe-Interpolation für ${label}`,
                    `Keyframe interpolation for ${label}`,
                  )}
                  value={key.interpolation}
                  options={[
                    { value: 'linear', label: text('Linear', 'Linear') },
                    { value: 'smooth', label: text('Weich', 'Smooth') },
                    { value: 'hold', label: text('Halten', 'Hold') },
                  ]}
                  disabled={disabled}
                  onChange={(value) =>
                    dispatch({
                      type: 'KEYFRAME_INTERPOLATION',
                      id: clip.id,
                      field,
                      value: value as 'linear' | 'smooth' | 'hold',
                    })
                  }
                />
              )}
            </Editable>
          );
        })}
      </Editable>
    </>
  );
}

export function EditorGainEnvelope({
  clip,
  state,
  dispatch,
  disabled,
  onDraftChange,
}: {
  clip: EditorClip;
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
  disabled: boolean;
  onDraftChange: (pending: boolean) => void;
}) {
  const text = useText();
  const [selectedTime, setSelectedTime] = useState<number | null>(null);
  const points = clip.gainPoints || [];
  const selected = points.find((point) => point.time === selectedTime) || points[0];
  const inside = state.playhead >= clip.start && state.playhead < clip.start + clip.duration;
  return (
    <Editable
      id="editor.inspector.gain-envelope"
      name="Gain envelope"
      source={SOURCE}
      layout="flex"
      container
      className="editor-gain-envelope"
    >
      <Button
        size="compact"
        disabled={disabled || !inside}
        title={
          !inside
            ? text(
                'Abspielposition in einen entsperrten Audioclip setzen.',
                'Move the playhead inside an unlocked audio clip.',
              )
            : undefined
        }
        onClick={() => {
          const time = Math.round((clip.sourceIn + state.playhead - clip.start) * 48000) / 48000;
          dispatch({
            type: 'GAIN_POINT_SET',
            id: clip.id,
            time,
            value: editorGainAt(clip, state.playhead),
          });
          setSelectedTime(time);
        }}
      >
        {text('Verstärkungspunkt an Abspielposition hinzufügen', 'Add gain point at playhead')}
      </Button>
      {points.length > 0 && (
        <Select
          label={text('Punkt der Lautstärkehüllkurve', 'Gain envelope point')}
          value={String(selected?.time)}
          options={points.map((point) => ({
            value: String(point.time),
            label: `${timecode(clip.start + point.time - clip.sourceIn)} · ${Math.round(editorGainAt(clip, clip.start + point.time - clip.sourceIn) * 100) / 100} dB`,
          }))}
          onChange={(value) => setSelectedTime(Number(value))}
        />
      )}
      {selected && (
        <>
          <NumberField
            key={`gain-time:${clip.id}:${selected.time}`}
            label={text('Punktzeit (s)', 'Point time (s)')}
            value={clip.start + selected.time - clip.sourceIn}
            min={clip.start}
            max={clip.start + clip.duration - 1 / 48000}
            step={0.001}
            disabled={disabled}
            onDraftChange={onDraftChange}
            onChange={(value) => {
              const time = value - clip.start + clip.sourceIn;
              dispatch({
                type: 'GAIN_POINT_SET',
                id: clip.id,
                time,
                previousTime: selected.time,
                value: editorGainAt(clip, clip.start + selected.time - clip.sourceIn),
              });
              setSelectedTime(Math.round(time * 48000) / 48000);
            }}
          />
          <NumberField
            key={`gain-value:${clip.id}:${selected.time}`}
            label={text('Punktverstärkung (dB)', 'Point gain (dB)')}
            value={editorGainAt(clip, clip.start + selected.time - clip.sourceIn)}
            min={-60}
            max={24}
            step={0.1}
            disabled={disabled}
            onDraftChange={onDraftChange}
            onChange={(value) =>
              dispatch({ type: 'GAIN_POINT_SET', id: clip.id, time: selected.time, value })
            }
          />
          <Button
            size="compact"
            disabled={disabled}
            onClick={() =>
              dispatch({ type: 'GAIN_POINT_REMOVE', id: clip.id, time: selected.time })
            }
          >
            {text('Verstärkungspunkt löschen', 'Delete gain point')}
          </Button>
        </>
      )}
    </Editable>
  );
}

export function EditorClipFades({
  clip,
  dispatch,
  disabled,
  onDraftChange,
}: {
  clip: EditorClip;
  dispatch: Dispatch<EditorAction>;
  disabled: boolean;
  onDraftChange: (pending: boolean) => void;
}) {
  const text = useText();
  return (
    <div className="editor-clip-fade-fields">
      {(['fadeIn', 'fadeOut'] as const).map((field) => (
        <NumberField
          key={`${clip.id}:${field}`}
          label={
            field === 'fadeIn'
              ? text('Einblenden (s)', 'Fade in (s)')
              : text('Ausblenden (s)', 'Fade out (s)')
          }
          value={clip[field] ?? 0}
          min={0}
          max={clip.duration}
          step={0.1}
          disabled={disabled}
          onDraftChange={onDraftChange}
          onChange={(value) => dispatch({ type: 'CLIP_FADE', id: clip.id, field, value })}
        />
      ))}
      <Select
        label={text('Blendenkurve', 'Fade curve')}
        value={clip.fadeCurve ?? 'linear'}
        disabled={disabled}
        options={[
          { value: 'linear', label: text('Linear', 'Linear') },
          { value: 'smooth', label: text('Weich', 'Smooth') },
        ]}
        onChange={(value) =>
          dispatch({ type: 'CLIP_FADE_CURVE', id: clip.id, value: value as 'linear' | 'smooth' })
        }
      />
    </div>
  );
}

export function EditorRangeInspector({
  state,
  dispatch,
  onDraftChange,
}: {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
  onDraftChange: (pending: boolean) => void;
}) {
  const text = useText();
  const [gain, setGain] = useState(0);
  const range = state.timeRange;
  if (!range) return null;
  return (
    <Editable
      id="editor.inspector.range"
      name="Range inspector"
      source={SOURCE}
      layout="flex"
      container
      className="editor-range-fields"
    >
      <h3>{text('Bereich', 'Range')}</h3>
      <p className="editor-secondary">
        {text(
          `${state.rangeTracks.length} Spuren im Bereich`,
          `${state.rangeTracks.length} scoped tracks`,
        )}
      </p>
      {state.document.tracks.map((track) => (
        <Checkbox
          key={track.id}
          label={track.name}
          checked={state.rangeTracks.includes(track.id)}
          onChange={(included) => dispatch({ type: 'RANGE_TRACK', id: track.id, included })}
        />
      ))}
      <NumberField
        label={text('Bereichsbeginn (s)', 'Range start (s)')}
        value={range.start}
        min={0}
        max={range.end - FRAME}
        step={FRAME}
        onDraftChange={onDraftChange}
        onChange={(value) => dispatch({ type: 'TIME_RANGE', edge: 'start', value })}
      />
      <NumberField
        label={text('Bereichsende (s)', 'Range end (s)')}
        value={range.end}
        min={range.start + FRAME}
        step={FRAME}
        onDraftChange={onDraftChange}
        onChange={(value) => dispatch({ type: 'TIME_RANGE', edge: 'end', value })}
      />
      <p className="editor-secondary">
        {text('Dauer', 'Duration')}: {timecode(range.end - range.start)}
      </p>
      <NumberField
        label={text('Bereichsverstärkung (dB)', 'Range gain change (dB)')}
        value={gain}
        min={-60}
        max={24}
        step={0.1}
        onChange={setGain}
      />
      <Button
        size="compact"
        disabled={!state.rangeTracks.length || !gain}
        onClick={() => {
          dispatch({ type: 'RANGE_GAIN', value: gain });
          setGain(0);
        }}
      >
        {text('Verstärkung anwenden', 'Apply gain change')}
      </Button>
      <Button
        size="compact"
        disabled={state.document.tracks.some((track) => track.locked)}
        onClick={() => dispatch({ type: 'RANGE_REMOVE' })}
      >
        {text('Zeit auf allen Spuren entfernen', 'Remove time on all tracks')}
      </Button>
      <Button size="compact" onClick={() => dispatch({ type: 'TIME_RANGE_CLEAR' })}>
        {text('Bereich löschen', 'Clear range')}
      </Button>
    </Editable>
  );
}

export function EditorClipAutomation({ clip, audio }: { clip: EditorClip; audio: boolean }) {
  const keys = audio ? clip.gainPoints || [] : Object.values(clip.keyframes || {}).flat();
  if (!keys.length && !clip.fadeIn && !clip.fadeOut) return null;
  const x = (time: number) => ((time - clip.sourceIn) / clip.duration) * 100;
  return (
    <svg
      className="editor-clip-automation"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {audio && keys.length > 1 && (
        <polyline
          points={keys
            .map((key) => `${x(key.time)},${70 - Math.max(-24, Math.min(12, key.value)) * 1.5}`)
            .join(' ')}
        />
      )}
      {keys
        .filter((key) => key.time >= clip.sourceIn && key.time <= clip.sourceIn + clip.duration)
        .map((key, index) => (
          <circle
            key={`${key.time}-${index}`}
            cx={x(key.time)}
            cy={audio ? 70 - Math.max(-24, Math.min(12, key.value)) * 1.5 : 26}
            r="1.3"
          />
        ))}
      {Boolean(clip.fadeIn) && (
        <path
          className="editor-fade-area"
          d={`M0,100 L${((clip.fadeIn ?? 0) / clip.duration) * 100},0 L0,0 Z`}
        />
      )}
      {Boolean(clip.fadeOut) && (
        <path
          className="editor-fade-area"
          d={`M100,100 L${100 - ((clip.fadeOut ?? 0) / clip.duration) * 100},0 L100,0 Z`}
        />
      )}
    </svg>
  );
}
