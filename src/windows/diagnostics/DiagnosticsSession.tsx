import { useLayoutEffect, useRef, type Dispatch } from 'react';
import { Button } from '../../components';
import { LedgerCard } from '../../components/LedgerCard';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import { ledgerRows, type LedgerSessionAction, type LedgerSessionState } from '../../mocks/ledger';
import { useTheme } from '../../tokens/theme';
import { DiagnosticsSectionHeader } from './DiagnosticsPrimitives';
import { DiagnosticsSessionTimeline } from './DiagnosticsSessionTimeline';

export function DiagnosticsSession({
  ledger,
  dispatch,
  onShowInLog,
  onOpenAt,
  onAssistedFix,
  onStatus,
}: {
  ledger: LedgerSessionState;
  dispatch: Dispatch<LedgerSessionAction>;
  onShowInLog: (id?: string) => void;
  onOpenAt?: (ms: number) => void;
  onAssistedFix?: (id: string) => void;
  onStatus: (message: string) => void;
}) {
  const text = useText(),
    { locale } = useTheme();
  const controls = useRef<HTMLDivElement>(null),
    restoreFocus = useRef(false);
  const stopped = ledger.phase === 'stopped',
    entries = ledgerRows(ledger, locale);
  const degraded = ledger.entries.some(
    (entry) => entry.entryId === 'rec.audio.degraded' && entry.active,
  );
  useLayoutEffect(() => {
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    controls.current?.querySelector<HTMLButtonElement>('[data-ledger-reset]')?.focus();
  }, [ledger.phase]);
  return (
    <Editable
      id="diagnostics.ledger"
      name="SessionLedger"
      source="app/quick/ExoSnap/Quick/DiagnosticsPage.qml"
      container
      layout="flex"
    >
      <section
        className="diagnostics-ledger"
        aria-label={text('Synthetisches Sitzungsprotokoll', 'Synthetic session ledger')}
      >
        <DiagnosticsSectionHeader
          title={
            stopped
              ? text('Letzte Sitzung', 'Last session')
              : text('In dieser Session beobachtet', 'Observed in this session')
          }
          meta={
            stopped
              ? text(
                  'Eingefrorene Belege · nach Budgetüberschreitung',
                  'Frozen evidence · ordered by budget overrun',
                )
              : text(
                  'bleibt bis Stopp · Reihenfolge = zuerst gesehen',
                  'stays until Stop · order = first seen',
                )
          }
        />
        <div className={stopped ? 'diag-last-session' : 'diag-current-session'}>
          {stopped && (
            <Editable
              id="diagnostics.session"
              name="ExoLastSessionCard"
              source="app/quick/ExoSnap/Quick/ExoLastSessionCard.qml"
              container
            >
              <header className="diag-last-session-title">
                <h3>
                  {text(
                    'Letzte Aufnahme · 2 Probleme beobachtet',
                    'Last recording · 2 problems observed',
                  )}
                </h3>
                <code>exosnap-fixture-session.mkv</code>
              </header>
              <div className="diag-session-facts">
                {[
                  [
                    text('Tatsächlicher Frame-Verlust', 'Actual frames dropped'),
                    '0',
                    text('von 750 erfasst', 'of 750 captured'),
                  ],
                  [
                    text('Erreichte FPS', 'Achieved fps'),
                    '59.99 fps',
                    text('Ziel 60 fps', 'Target 60 fps'),
                  ],
                  [
                    text('Maximaler verbleibender Drift', 'Peak remaining drift'),
                    '1.7 ms',
                    text('Restabweichung der Geräteuhr', 'Device-clock residual'),
                  ],
                  [
                    text('Datei', 'File'),
                    text('Erfolgreich abgeschlossen', 'Finalized successfully'),
                    '42.8 MB · AV1',
                  ],
                  [text('Betroffene Pacing-Slots', 'Affected pacing slots'), '—', ''],
                  [
                    text('Audio-Unterbrechungen', 'Audio interruptions'),
                    '0',
                    text('Verlust einer Audioquelle beobachtet', 'Audio source loss occurred'),
                  ],
                ].map(([label, value, sub]) => (
                  <div key={label}>
                    <small>{label}</small>
                    <strong>{value}</strong>
                    <p>{sub}</p>
                  </div>
                ))}
              </div>
              <DiagnosticsSessionTimeline
                durationMs={ledger.nowMs}
                mediaDurationMs={ledger.nowMs}
                marks={ledger.entries.flatMap((entry) =>
                  entry.occurrences.map((occurrence) => ({
                    startMs: occurrence.startMs,
                    durationMs: (occurrence.endMs ?? occurrence.startMs + 100) - occurrence.startMs,
                    title: entry.entryId,
                    text: occurrence.text,
                    worstText: occurrence.worstText ?? '',
                  })),
                )}
                onOpenAt={onOpenAt}
              />
            </Editable>
          )}
          <p className="diagnostics-ledger-fixture-note">
            {text(
              'Synthetisches Sitzungsbeispiel · keine Live-Messungen. Die Aktionen öffnen lokale Protokolle, Editor und Audioeinstellungen.',
              'Synthetic session example · no live measurements. Actions open local logs, the Editor and Audio settings.',
            )}
          </p>
          {entries.map((entry) => (
            <Editable
              key={entry.entryId}
              id={`diagnostics.ledger.${entry.entryId}`}
              name="ExoLedgerCard"
              source="app/quick/ExoSnap/Quick/ExoLedgerCard.qml"
            >
              <LedgerCard
                {...entry}
                onExpandedChange={(expanded) =>
                  dispatch({ type: 'expand', entryId: entry.entryId, expanded })
                }
                onShowInLog={onShowInLog}
                onOpenAt={onOpenAt}
                onAssistedFix={onAssistedFix}
              />
            </Editable>
          ))}
          {stopped && (
            <div className="diag-session-actions">
              <Button
                size="compact"
                onClick={() =>
                  onStatus(
                    text(
                      'Beispieldatei: C:\\Recordings\\exosnap-fixture-session.mkv · keine Datei auf diesem Gerät',
                      'Fixture file: C:\\Recordings\\exosnap-fixture-session.mkv · no file on this device',
                    ),
                  )
                }
              >
                {text('In Ordner anzeigen', 'Show in folder')}
              </Button>
              <Button quiet size="compact" onClick={() => onOpenAt?.(0)}>
                {text('In Bearbeiten öffnen', 'Open in Editor')}
              </Button>
              <Button quiet size="compact" onClick={() => onShowInLog()}>
                {text('Log anzeigen', 'View log')}
              </Button>
            </div>
          )}
        </div>
        <div ref={controls} className="diagnostics-ledger-controls">
          {!stopped && (
            <>
              <Button
                size="compact"
                disabled={!degraded}
                onClick={() => dispatch({ type: 'settle', entryId: 'rec.audio.degraded' })}
              >
                {text('Beruhigung simulieren', 'Simulate condition settling')}
              </Button>
              <Button
                size="compact"
                onClick={() => {
                  restoreFocus.current = true;
                  dispatch({ type: 'stop' });
                }}
              >
                {text('Beispielsitzung stoppen', 'Stop fixture session')}
              </Button>
            </>
          )}
          <Button
            data-ledger-reset
            size="compact"
            quiet
            onClick={() => dispatch({ type: 'reset', scenario: 'diagnostics-ledger' })}
          >
            {text('Beispiel zurücksetzen', 'Reset fixture')}
          </Button>
        </div>
      </section>
    </Editable>
  );
}
