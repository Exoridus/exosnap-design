import { useEffect, useRef, useState } from 'react';
import { Button, Icon } from '../../components';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import { tokens, useTheme } from '../../tokens/theme';

export function CountdownOverlay({
  scenario = 'countdown',
  remainingSeconds,
  durationSeconds = 3,
  progressFraction,
}: {
  scenario?: string;
  remainingSeconds?: number;
  durationSeconds?: number;
  progressFraction?: number;
}) {
  const { accent } = useTheme();
  const [remaining, setRemaining] = useState(scenario === 'hud-countdown' ? 2 : durationSeconds);
  useEffect(() => {
    if (scenario !== 'countdown-running' || remainingSeconds !== undefined) return;
    const id = window.setInterval(() => setRemaining((value) => Math.max(0, value - 0.1)), 100);
    return () => window.clearInterval(id);
  }, [scenario, remainingSeconds]);
  const value = remainingSeconds ?? remaining;
  const progress =
    progressFraction ??
    (scenario === 'hud-countdown'
      ? 0.35
      : durationSeconds > 0
        ? Math.max(0, Math.min(1, value / durationSeconds))
        : 1);
  return (
    <Editable
      id="countdown.root"
      name="OverlayCountdown"
      source="app/quick/ExoSnap/Quick/OverlayCountdown.qml"
      className="aux-capture-stage"
      container
    >
      {value > 0 && (
        <div
          className="aux-countdown"
          role="status"
          aria-label={`Countdown ${Math.ceil(value)}`}
          style={{ color: tokens.accents[accent].dark }}
        >
          <svg viewBox="0 0 124 124" aria-hidden="true">
            <circle cx="62" cy="62" r="57" className="aux-countdown-track" />
            <circle
              cx="62"
              cy="62"
              r="57"
              pathLength="1"
              strokeDasharray={`${progress} 1`}
              transform="rotate(-90 62 62)"
            />
          </svg>
          <strong>{Math.max(1, Math.ceil(value))}</strong>
        </div>
      )}
    </Editable>
  );
}

export const recordingHudScenarios = [
  'hud-recording',
  'hud-paused',
  'hud-warning',
  'hud-diagnostics',
  'hud-diagnostics-technical',
  'hud-controls',
  'hud-all',
] as const;
export function RecordingHud({ scenario = 'hud-recording' }: { scenario?: string }) {
  const paused = ['hud-paused', 'paused'].includes(scenario),
    warning = ['hud-warning', 'warning'].includes(scenario);
  const technical = scenario === 'hud-diagnostics-technical';
  const diagnostic = [
    'hud-diagnostics',
    'hud-diagnostics-technical',
    'hud-all',
    'hud-full',
    'hud-diagnostics-only',
  ].includes(scenario);
  const diagnosticsOnly = scenario === 'hud-diagnostics-only';
  const text = useText();
  const { accent } = useTheme();
  return (
    <Editable
      id="hud.root"
      name="OverlayRecording"
      source="app/quick/ExoSnap/Quick/OverlayRecording.qml"
      className="aux-capture-stage"
      container
    >
      <div
        className="aux-recording-hud"
        role="status"
        aria-label={
          paused
            ? text('Aufnahme pausiert', 'Recording paused')
            : warning
              ? text('Aufnahme mit verworfenen Frames', 'Recording with dropped frames')
              : text('Aufnahme läuft', 'Recording in progress')
        }
      >
        {diagnostic && (
          <>
            <span className="aux-hud-token">
              <span>{text('Status', 'health')}</span>—
            </span>
            <i>·</i>
            {technical && (
              <>
                <span className="aux-hud-token">
                  <span>{text('capture', 'capture')}</span>60.0
                </span>
                <i>·</i>
              </>
            )}
            <span className="aux-hud-token">
              <span>drop</span>
              <b>0</b>
            </span>
            <i>·</i>
            {technical && (
              <>
                <span className="aux-hud-token">
                  <span>drift</span>-8 ms
                </span>
                <i>·</i>
              </>
            )}
            <span className="aux-hud-muted" aria-label={text('Mikrofon stumm', 'Microphone muted')}>
              <Icon name="mic" size={15} />
            </span>
            {!diagnosticsOnly && <i>·</i>}
          </>
        )}
        {!diagnosticsOnly && (
          <>
            <span
              className="aux-hud-glyph"
              data-state={paused ? 'paused' : warning ? 'warning' : 'recording'}
              style={paused ? { color: tokens.accents[accent].dark } : undefined}
            >
              {paused || warning ? <Icon name={paused ? 'pause' : 'warning'} size={10} /> : <i />}
            </span>
            <code>0:14:22</code>
          </>
        )}
        {technical && <span>812 MB</span>}
      </div>
    </Editable>
  );
}

export function QuickControlPill({ scenario = 'quick-controls' }: { scenario?: string }) {
  const text = useText();
  const [paused, setPaused] = useState(scenario === 'quick-controls-paused'),
    [closed, setClosed] = useState(false),
    [captured, setCaptured] = useState(false),
    [expanded, setExpanded] = useState(true);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const root = useRef<HTMLDivElement>(null);
  const gesture = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
    travelled: number;
  } | null>(null);
  const clamp = (x: number, y: number, width: number) => {
    const box = root.current?.getBoundingClientRect();
    const maxX = Math.max(0, ((box?.width ?? width) - width) / 2),
      maxY = Math.max(0, ((box?.height ?? 48) - 48) / 2);
    return { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
  };
  const toggle = () => {
    setExpanded(!expanded);
    setPosition(clamp(position.x + (expanded ? 75 : -75), position.y, expanded ? 44 : 194));
  };
  return (
    <Editable
      id="quick-controls.root"
      name="OverlayQuickControlPill"
      source="app/quick/ExoSnap/Quick/OverlayQuickControlPill.qml"
      className="aux-capture-stage"
      container
    >
      <div ref={root} className="aux-quick-stage">
        {closed ? (
          <Button onClick={() => setClosed(false)}>
            {text('Bedienelemente anzeigen', 'Show controls')}
          </Button>
        ) : (
          <div
            className="aux-quick-controls"
            data-expanded={expanded}
            style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
          >
            {expanded && (
              <div className="aux-quick-actions">
                <button
                  type="button"
                  aria-label={
                    paused
                      ? text('Aufnahme fortsetzen', 'Resume recording')
                      : text('Aufnahme pausieren', 'Pause recording')
                  }
                  onClick={() => setPaused(!paused)}
                >
                  <span>
                    <Icon name={paused ? 'run' : 'pause'} size={18} />
                  </span>
                </button>
                <button
                  type="button"
                  data-stop
                  aria-label={text('Aufnahme stoppen', 'Stop recording')}
                  onClick={() => setClosed(true)}
                >
                  <span>
                    <Icon name="stop" size={18} />
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={text('Einzelbild aufnehmen', 'Capture frame')}
                  onClick={() => setCaptured(true)}
                >
                  <span>
                    <Icon name="shutter" size={18} />
                  </span>
                </button>
              </div>
            )}
            <div className="aux-quick-secondary">
              <button
                type="button"
                aria-label={text('Schnellsteuerung ausblenden', 'Hide quick controls')}
                onClick={() => setClosed(true)}
              >
                <Icon name="close" size={14} />
              </button>
              <button
                type="button"
                className="aux-quick-grip"
                aria-label={
                  expanded
                    ? text('Schnellsteuerung einklappen', 'Collapse quick controls')
                    : text('Schnellsteuerung ausklappen', 'Expand quick controls')
                }
                aria-description={text(
                  'Ziehen verschiebt die Schnellsteuerung. Klicken klappt sie ein oder aus.',
                  'Drag to move quick controls. Click to collapse or expand.',
                )}
                onClick={(event) => {
                  if (event.detail === 0) toggle();
                }}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  gesture.current = {
                    x: event.clientX,
                    y: event.clientY,
                    left: position.x,
                    top: position.y,
                    travelled: 0,
                  };
                }}
                onPointerMove={(event) => {
                  const start = gesture.current;
                  if (!start) return;
                  const dx = event.clientX - start.x,
                    dy = event.clientY - start.y;
                  start.travelled = Math.max(start.travelled, Math.abs(dx) + Math.abs(dy));
                  if (start.travelled > 4)
                    setPosition(clamp(start.left + dx, start.top + dy, expanded ? 194 : 44));
                }}
                onPointerUp={() => {
                  if (gesture.current && gesture.current.travelled <= 4) toggle();
                  gesture.current = null;
                }}
                onPointerCancel={() => {
                  gesture.current = null;
                }}
              >
                <Icon name="grip" size={14} />
              </button>
            </div>
          </div>
        )}
        {captured && (
          <output className="aux-capture-feedback">
            {text('Frame aufgenommen · Simulation', 'Frame captured · simulation')}
          </output>
        )}
      </div>
    </Editable>
  );
}
