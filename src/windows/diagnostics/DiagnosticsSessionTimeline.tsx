import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';

export interface SessionTimelineMark {
  startMs: number;
  durationMs: number;
  title: string;
  text: string;
  worstText: string;
}

/** Native session-clock marks seek their exact start; the unmarked track seeks its position. */
export function DiagnosticsSessionTimeline({
  durationMs,
  mediaDurationMs = 0,
  marks,
  onOpenAt,
}: {
  durationMs: number;
  mediaDurationMs?: number;
  marks: SessionTimelineMark[];
  onOpenAt?: (ms: number) => void;
}) {
  const text = useText();
  const clock = (ms: number) =>
    `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  const ticks = [0];
  for (let at = 180000; at <= durationMs - 180000; at += 180000) ticks.push(at);
  if (durationMs > 0) ticks.push(durationMs);
  const open = (position: number) =>
    onOpenAt?.(Math.max(0, mediaDurationMs > 0 ? Math.min(position, mediaDurationMs) : position));
  return (
    <Editable
      id="diagnostics.session.timeline"
      name="ExoSessionTimeline"
      source="app/quick/ExoSnap/Quick/ExoSessionTimeline.qml"
      container
    >
      <div
        className="diag-session-timeline"
        aria-label={text('Sitzungszeitleiste', 'Session timeline')}
      >
        <div
          className="diag-session-marks"
          onClick={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (durationMs <= 0 || bounds.width <= 0) return open(0);
            const x = Math.max(0, Math.min(bounds.width, event.clientX - bounds.left));
            const mark = marks.find((candidate) => {
              const left = (bounds.width * candidate.startMs) / durationMs;
              return (
                x >= left &&
                x <= left + Math.max(2, (bounds.width * candidate.durationMs) / durationMs)
              );
            });
            open(mark?.startMs ?? Math.round((x / bounds.width) * durationMs));
          }}
        >
          {marks.map((mark, index) => (
            <button
              key={`${mark.startMs}-${index}`}
              type="button"
              aria-label={text(
                `Vorkommnis bei ${mark.text} öffnen`,
                `Open occurrence at ${mark.text}`,
              )}
              title={`${mark.title} · ${mark.text} · ${Math.round(mark.durationMs / 100) / 10} s · ${mark.worstText}`}
              style={{
                left: durationMs > 0 ? `${(mark.startMs / durationMs) * 100}%` : 0,
                width: durationMs > 0 ? `max(2px, ${(mark.durationMs / durationMs) * 100}%)` : 2,
              }}
              onClick={(event) => {
                // Keyboard activation has no pointer position. Pointer clicks are resolved once
                // by the track, including overlaps, in source mark order.
                if (
                  event.detail === 0 ||
                  event.currentTarget.parentElement!.getBoundingClientRect().width <= 0
                ) {
                  event.stopPropagation();
                  open(mark.startMs);
                }
              }}
            />
          ))}
        </div>
        <div className="diag-session-ticks">
          {ticks.map((tick) => (
            <span key={tick} style={{ left: durationMs > 0 ? `${(tick / durationMs) * 100}%` : 0 }}>
              {clock(tick)}
            </span>
          ))}
        </div>
      </div>
    </Editable>
  );
}
