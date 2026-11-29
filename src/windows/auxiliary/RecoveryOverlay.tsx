import { useEffect, useState } from 'react';
import { Button, Progress } from '../../components';
import { NativeOverlayCard } from '../../components/NativeOverlayCard';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';

interface Candidate {
  id: string;
  name: string;
  meta: string;
  canContinue: boolean;
  armed: boolean;
  progress: number;
  busy: boolean;
  finished: boolean;
}
export function RecoveryOverlay({
  scenario = 'recovery',
  onDismiss,
  onContinue,
}: {
  scenario?: string;
  onDismiss?: () => void;
  onContinue?: () => void;
}) {
  const text = useText();
  const [dismissed, setDismissed] = useState(false);
  const [continued, setContinued] = useState(false);
  const [rows, setRows] = useState<Candidate[]>(() => [
    {
      id: 'recording-a',
      name: 'Session 2026-08-10 21-14.mkv',
      meta: '1 GB · 2026-08-10 · MKV',
      canContinue: true,
      armed: false,
      progress: 0,
      busy: false,
      finished: false,
    },
    ...(scenario === 'recovery-multi'
      ? [
          {
            id: 'recording-b',
            name: 'Clip 2026-08-09 18-02.mp4',
            meta: '252 MB · 2026-08-09 · MP4',
            canContinue: false,
            armed: false,
            progress: 0,
            busy: false,
            finished: false,
          },
        ]
      : []),
  ]);
  const busy = rows.some((row) => row.busy);
  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(
      () =>
        setRows((items) =>
          items
            .map((row) =>
              row.busy
                ? {
                    ...row,
                    progress: Math.min(100, row.progress + 20),
                    busy: row.progress + 20 < 100,
                    finished: row.progress + 20 >= 100,
                  }
                : row,
            )
            .filter((row) => !row.finished),
        ),
      400,
    );
    return () => window.clearInterval(timer);
  }, [busy]);
  useEffect(() => {
    if (!rows.length && !dismissed) {
      setDismissed(true);
      onDismiss?.();
    }
  }, [rows.length, dismissed, onDismiss]);
  const dismiss = () => {
    if (!busy) {
      setDismissed(true);
      onDismiss?.();
    }
  };
  if (dismissed)
    return (
      <div className="aux-overlay-result" role="status">
        {!rows.length
          ? text(
              'Keine unterbrochenen Aufnahmen mehr vorhanden.',
              'No interrupted recordings remain.',
            )
          : continued
            ? text('Aufnahme wird fortgesetzt · Simulation', 'Recording continues · simulation')
            : text('Für den nächsten Start behalten', 'Kept for the next launch')}
      </div>
    );
  return (
    <Editable
      id="recovery.root"
      name="RecoveryOverlay"
      source="app/quick/ExoSnap/Quick/RecoveryOverlay.qml"
      className="aux-modal-stage"
      container
    >
      <NativeOverlayCard
        subtitle={text('WIEDERHERSTELLUNG', 'RECOVERY')}
        title={text('Unterbrochene Aufnahmen wiederherstellen', 'Recover interrupted recordings')}
        hint={text(
          'Diese Aufnahmen wurden unterbrochen, bevor sie gespeichert werden konnten. „Abschließen“ speichert sie wie ursprünglich konfiguriert. „Fortsetzen“ setzt die Aufnahme am letzten Punkt fort. Sie können auch später entscheiden; die Einträge bleiben bis zum nächsten Start erhalten.',
          'These recordings were interrupted before they could be saved. Finish saves the recording as originally configured. Continue resumes recording from where you left off. Or decide later — entries stay for the next launch.',
        )}
        dismissible={!busy}
        onDismiss={dismiss}
        actions={
          <>
            <span className="exo-spacer" />
            <Button quiet disabled={busy} onClick={dismiss}>
              {text('Später entscheiden', 'Decide later')}
            </Button>
          </>
        }
      >
        {rows.length ? (
          rows.map((row) => (
            <section
              className="aux-recovery-row"
              key={row.id}
              aria-label={`Interrupted recording ${row.name}`}
            >
              <header>
                <strong>{row.name}</strong>
                <code>{row.meta}</code>
              </header>
              {row.busy ? (
                <div className="aux-recovery-actions">
                  <Progress
                    value={row.progress}
                    label={text('Aufnahme abschließen', 'Finish recording')}
                  />
                  <Button
                    quiet
                    onClick={() =>
                      setRows((items) =>
                        items.map((item) =>
                          item.id === row.id ? { ...item, busy: false, progress: 0 } : item,
                        ),
                      )
                    }
                  >
                    {text('Abbrechen', 'Cancel')}
                  </Button>
                </div>
              ) : (
                <div className="aux-recovery-actions">
                  {row.finished ? (
                    <span role="status">{text('Aufnahme gespeichert', 'Recording saved')}</span>
                  ) : (
                    <>
                      <Button
                        tone="primary"
                        disabled={busy}
                        aria-label={text(
                          `${row.name} fertig speichern`,
                          `Finish saving ${row.name}`,
                        )}
                        onClick={() =>
                          setRows((items) =>
                            items.map((item) =>
                              item.id === row.id
                                ? { ...item, busy: true, armed: false, progress: 0 }
                                : { ...item, armed: false },
                            ),
                          )
                        }
                      >
                        {text('Abschließen', 'Finish')}
                      </Button>
                      {row.canContinue && (
                        <Button
                          disabled={busy}
                          aria-label={text(
                            `Aufnahme in ${row.name} fortsetzen`,
                            `Continue recording into ${row.name}`,
                          )}
                          onClick={() => {
                            setContinued(true);
                            setDismissed(true);
                            onContinue?.();
                          }}
                        >
                          {text('Fortsetzen', 'Continue')}
                        </Button>
                      )}
                    </>
                  )}
                  <span className="exo-spacer" />
                  <Button
                    tone="destructive"
                    disabled={busy}
                    aria-label={
                      row.armed
                        ? text(`Löschen von ${row.name} bestätigen`, `Confirm deleting ${row.name}`)
                        : text(`${row.name} löschen`, `Delete ${row.name}`)
                    }
                    onClick={() =>
                      setRows((items) =>
                        row.armed
                          ? items.filter((item) => item.id !== row.id)
                          : items.map((item) => ({ ...item, armed: item.id === row.id })),
                      )
                    }
                  >
                    {row.armed
                      ? text('Löschen bestätigen', 'Confirm delete')
                      : text('Löschen', 'Delete')}
                  </Button>
                </div>
              )}
            </section>
          ))
        ) : (
          <p role="status">
            {text(
              'Keine unterbrochenen Aufnahmen mehr vorhanden.',
              'No interrupted recordings remain.',
            )}
          </p>
        )}
      </NativeOverlayCard>
    </Editable>
  );
}
