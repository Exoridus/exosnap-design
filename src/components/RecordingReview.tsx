import { useEffect, useState } from 'react';
import { assetUrl, IconButton, Slider } from './index';
import { Editable } from '../inspector/Editable';
import { useText } from '../locales';
import './recording-review.css';

function reviewTime(value: number) {
  const seconds = Math.max(0, Math.floor(value / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/** RecordingReview.qml; the deterministic source-derived still stands in for decoded media. */
export function RecordingReview({
  durationMs,
  initialPositionMs = 0,
  onClose,
}: {
  durationMs: number;
  initialPositionMs?: number;
  onClose: () => void;
}) {
  const text = useText();
  const duration = Math.max(1000, durationMs);
  const [position, setPosition] = useState(Math.max(0, Math.min(duration, initialPositionMs)));
  const [playing, setPlaying] = useState(false),
    [muted, setMuted] = useState(false),
    [volume, setVolume] = useState(80),
    [audioOpen, setAudioOpen] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(
      () => setPosition((value) => Math.min(duration, value + 250)),
      250,
    );
    return () => window.clearInterval(timer);
  }, [playing, duration]);
  useEffect(() => {
    if (position >= duration) setPlaying(false);
  }, [position, duration]);
  const toggle = () => {
    if (position >= duration) setPosition(0);
    setPlaying(!playing);
  };
  return (
    <Editable
      id="recorder.review"
      name="RecordingReview"
      source="app/quick/ExoSnap/Quick/RecordingReview.qml"
      className="recording-review"
      container
    >
      <button
        className="recording-review-surface"
        type="button"
        aria-label={
          playing
            ? text('Wiedergabe pausieren', 'Pause recording preview')
            : text('Aufnahmevorschau abspielen', 'Play recording preview')
        }
        onClick={toggle}
      >
        <img
          src={assetUrl('assets/preview-content/record-review-12s.svg')}
          alt={text('Synthetische Aufnahmevorschau', 'Synthetic recording preview')}
        />
      </button>
      <IconButton
        className="recording-review-close"
        icon="close"
        label={text('Aufnahmevorschau schließen', 'Close recording review')}
        quiet
        onClick={onClose}
      />
      <div className="recording-review-controls">
        <IconButton
          icon={playing ? 'pause' : 'run'}
          label={
            playing
              ? text('Wiedergabe pausieren', 'Pause playback')
              : text('Aufnahme abspielen', 'Play recording')
          }
          quiet
          onClick={toggle}
        />
        <input
          type="range"
          min={0}
          max={duration}
          step={100}
          value={position}
          aria-label={text('Aufnahme durchsuchen', 'Seek recording')}
          aria-valuetext={`${reviewTime(position)} / ${reviewTime(duration)}`}
          onChange={(event) => setPosition(Number(event.target.value))}
        />
        <output>
          {reviewTime(position)} / {reviewTime(duration)}
        </output>
        <div className="recording-review-audio">
          <IconButton
            icon="speaker"
            label={text('Vorschau-Audio', 'Preview audio')}
            selected={audioOpen}
            quiet
            onClick={() => setAudioOpen(!audioOpen)}
          />
          {audioOpen && (
            <div className="recording-review-audio-panel">
              <Slider
                label={text('Vorschaulautstärke', 'Preview volume')}
                value={volume}
                onChange={setVolume}
              />
              <IconButton
                icon={muted ? 'mic' : 'speaker'}
                label={
                  muted
                    ? text('Ton einschalten', 'Unmute preview')
                    : text('Stummschalten', 'Mute preview')
                }
                selected={muted}
                quiet
                onClick={() => setMuted(!muted)}
              />
            </div>
          )}
        </div>
      </div>
    </Editable>
  );
}
