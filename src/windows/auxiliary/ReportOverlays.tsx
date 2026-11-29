import { useState } from 'react';
import { Button, Checkbox, Disclosure, Icon, KeyValueTable, Notice } from '../../components';
import { NativeOverlayCard } from '../../components/NativeOverlayCard';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';

export interface CrashDecision {
  action: 'send' | 'dont-send' | 'dismiss';
  policy: 'ask' | 'always' | 'never';
}
export function CrashReportOverlay({
  scenario = 'crash-report',
  onDecision,
}: {
  scenario?: string;
  onDecision?: (decision: CrashDecision) => void;
}) {
  const text = useText();
  const [remember, setRemember] = useState(scenario.includes('remember'));
  const [decision, setDecision] = useState<CrashDecision | null>(null);
  const [folderViewed, setFolderViewed] = useState(false);
  const noDump = scenario.includes('no-dump'),
    noFolder = scenario.includes('no-folder');
  const commit = (action: CrashDecision['action']) => {
    const next: CrashDecision = {
      action,
      policy: action === 'dismiss' || !remember ? 'ask' : action === 'send' ? 'always' : 'never',
    };
    setDecision(next);
    onDecision?.(next);
  };
  if (decision)
    return (
      <div className="aux-overlay-result" role="status" data-crash-policy={decision.policy}>
        {decision.action === 'send'
          ? text('Bericht in der Simulation ausgewählt', 'Report selected in this simulation')
          : decision.action === 'dont-send'
            ? text('Bericht wird nicht gesendet', 'Report will not be sent')
            : text('Entscheidung vertagt', 'Decision deferred')}
      </div>
    );
  return (
    <Editable
      id="crash-report.root"
      name="CrashReportOverlay"
      source="app/quick/ExoSnap/Quick/CrashReportOverlay.qml"
      className="aux-modal-stage"
      container
    >
      <NativeOverlayCard
        subtitle={text('PROBLEMBERICHT', 'PROBLEM REPORT')}
        severity="warning"
        title={text(
          'Die vorherige Session wurde nicht ordnungsgemäß beendet',
          'The previous session did not shut down normally',
        )}
        hint={
          noDump
            ? text(
                'Es ist nur begrenzter Session-Kontext verfügbar. Ohne Ihre Zustimmung wird nichts gesendet.',
                'Only limited session context is available. Nothing is sent unless you choose to.',
              )
            : text(
                'Ein lokaler Crash-Dump ist verfügbar und kann bei der Ursachenanalyse helfen. Ohne Ihre Zustimmung wird nichts gesendet.',
                'A local crash dump is available and can help determine the cause. Nothing is sent unless you choose to.',
              )
        }
        onDismiss={() => commit('dismiss')}
        persistent={
          <>
            <Checkbox
              label={text(
                'Diese Auswahl für künftige Abstürze merken',
                'Remember this choice for future crashes',
              )}
              checked={remember}
              onChange={setRemember}
            />
            {remember && (
              <p>
                {text(
                  '„Bericht senden“ aktiviert automatische Berichte. „Nicht senden“ unterbindet künftige Berichtsanfragen.',
                  "Send report will enable automatic reports. Don't send will stop future report prompts.",
                )}
              </p>
            )}
          </>
        }
        actions={
          <>
            <Button icon="folder" disabled={noFolder} onClick={() => setFolderViewed(true)}>
              {text('Absturzordner öffnen', 'Open crash folder')}
            </Button>
            <span className="exo-spacer" />
            <Button onClick={() => commit('dont-send')}>
              {text('Nicht senden', "Don't send")}
            </Button>
            <Button tone="primary" icon="send" onClick={() => commit('send')}>
              {text('Bericht senden', 'Send report')}
            </Button>
          </>
        }
      >
        {scenario.includes('recording') && (
          <Notice
            title={text(
              'Die Daten Ihrer unterbrochenen Aufnahme können wiederhergestellt werden.',
              'Your interrupted recording data is available for recovery.',
            )}
            tone="success"
          />
        )}
        <p className="native-overlay-eyebrow">{text('WAS PASSIERT IST', 'WHAT HAPPENED')}</p>
        <KeyValueTable
          rows={[
            {
              label: text('SITZUNG', 'SESSION'),
              value: text('Nicht ordnungsgemäß beendet', 'Did not shut down normally'),
            },
            {
              label: text('CRASH DUMP', 'CRASH DUMP'),
              value: noDump
                ? text('Nicht verfügbar', 'Unavailable')
                : text('Verfügbar', 'Available'),
            },
            {
              label: text('URSACHE', 'CAUSE'),
              value: text('Lokal nicht verfügbar', 'Not available locally'),
            },
            {
              label: 'VERSION',
              value:
                scenario === 'crash-report-long'
                  ? '0.9.0-rc5+build.20260812.eba270a · build eba270a301201882e9ca4d80'
                  : '0.9.0 · build a5d55f1',
            },
            {
              label: 'ENCODER',
              value:
                scenario === 'crash-report-long'
                  ? 'NVENC AV1 (10-bit, HDR10 passthrough) → Matroska + Opus 320 kbps'
                  : 'NVENC AV1 → MKV',
            },
          ]}
        />
        <Disclosure
          title={text('Was ist in diesem Bericht enthalten?', 'What is included in this report?')}
          initialOpen={scenario === 'crash-report-expanded'}
        >
          <p className="aux-report-copy">
            {text(
              'Enthält einen nativen Crash-Dump, falls verfügbar, und begrenzte App-Diagnosedaten. Aufnahmen sind nie enthalten.',
              'Includes a native crash dump when available and limited app diagnostics. Recordings are never included.',
            )}
          </p>
          {[
            {
              title: text('ENTHALTEN', 'INCLUDED'),
              kind: 'included',
              icon: 'check',
              items: [
                text('Nativer Crash-Dump, falls verfügbar', 'Native crash dump, when available'),
                text('Absturz- und Stack-Informationen', 'Crash and stack information'),
                text(
                  'Kontext zu Encoder, Container, Video- und Audio-Codec',
                  'Encoder, container, video and audio codec context',
                ),
              ],
            },
            {
              title: text('NICHT ENTHALTEN', 'NOT INCLUDED'),
              kind: 'excluded',
              icon: 'close',
              items: [
                text('Aufnahmen oder Aufnahmeinhalte', 'Recordings or recording content'),
                text('Ausgabedateien', 'Output files'),
                text('Einstellungen oder Presets', 'Settings or presets'),
                text('Anwendungslogs', 'Application logs'),
              ],
            },
          ].map((group) => (
            <div className="aux-report-group" key={group.kind} data-kind={group.kind}>
              <strong>
                <Icon name={group.icon} size={12} />
                {group.title}
              </strong>
              <ul>
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
          <p className="aux-report-copy">
            {text(
              'Wird an die EU-Region von Sentry gesendet. Der native Dump ist vom datenschutzbereinigten strukturierten Ereignis getrennt und kann Pfade geladener Module einschließlich des ExoSnap-Installationspfads enthalten. Ihre IP-Adresse wird für die Übertragung verwendet; Sentry ist so konfiguriert, dass sie nicht gespeichert wird.',
              "Sent to Sentry's EU region. The native dump is separate from the privacy-scrubbed structured event and can include loaded-module paths, including the ExoSnap install path. Your IP address is used in transit; Sentry is configured not to store it.",
            )}
          </p>
        </Disclosure>
        {folderViewed && (
          <p role="status" className="aux-report-copy">
            {text(
              'Lokaler Absturzordner angefordert · Simulation',
              'Local crash folder requested · simulation',
            )}
          </p>
        )}
      </NativeOverlayCard>
    </Editable>
  );
}

export function RecordingErrorOverlay({
  scenario = 'recording-error',
  onDismiss,
  onOpenLogs,
  failure = null,
}: {
  scenario?: string;
  onDismiss?: () => void;
  onOpenLogs?: () => void;
  failure?: 'encoder' | 'audio' | 'output' | null;
}) {
  const text = useText();
  const [result, setResult] = useState('');
  const canSend = !scenario.includes('no-report');
  const summary =
    failure === null
      ? text(
          'ExoSnap konnte diese Aufnahme nicht starten. Die folgenden Details können bei der Fehlersuche helfen.',
          "ExoSnap couldn't start this recording. The details below may help identify why.",
        )
      : failure === 'output'
        ? text(
            'Der Zielordner ist nicht beschreibbar. Wähle in den Einstellungen einen verfügbaren Ausgabeordner.',
            'The output folder is not writable. Choose an available output folder in Settings.',
          )
        : failure === 'audio'
          ? text(
              'Das ausgewählte Audiogerät ist nicht verfügbar. Prüfe die Audioquellen.',
              'The selected audio device is unavailable. Check the audio sources.',
            )
          : text(
              'Der Video-Encoder konnte nicht gestartet werden. Prüfe das Aufnahmeformat und versuche es erneut.',
              'The video encoder could not be started. Check the recording format and try again.',
            );
  const close = () => {
    setResult(text('Fehler geschlossen', 'Error dismissed'));
    onDismiss?.();
  };
  if (result)
    return (
      <div className="aux-overlay-result" role="status">
        {result}
      </div>
    );
  return (
    <Editable
      id="recording-error.root"
      name="RecordingErrorOverlay"
      source="app/quick/ExoSnap/Quick/RecordingErrorOverlay.qml"
      className="aux-modal-stage"
      container
    >
      <NativeOverlayCard
        subtitle={text('Aufnahme', 'RECORDING')}
        severity="error"
        title={text('Aufnahme konnte nicht starten', 'Recording could not start')}
        hint={summary}
        onDismiss={close}
        actions={
          <>
            {canSend && (
              <Button
                tone="primary"
                icon="send"
                onClick={() => {
                  setResult(
                    text(
                      'Fehlerbericht in der Simulation ausgewählt',
                      'Error report selected in this simulation',
                    ),
                  );
                  onDismiss?.();
                }}
              >
                {text('Bericht senden', 'Send report')}
              </Button>
            )}
            <Button
              onClick={() => {
                setResult(text('Logs angefordert', 'Logs requested'));
                onDismiss?.();
                onOpenLogs?.();
              }}
            >
              {text('Logs öffnen', 'Open logs')}
            </Button>
            <span className="exo-spacer" />
            <Button quiet onClick={close}>
              {text('Schließen', 'Close')}
            </Button>
          </>
        }
      >
        <Disclosure
          title={text('Technische Details', 'Technical details')}
          initialOpen={scenario.includes('expanded')}
        >
          <KeyValueTable
            rows={[
              {
                label: 'PHASE',
                value:
                  failure === 'output'
                    ? 'output.open'
                    : failure === 'audio'
                      ? 'audio.open'
                      : failure === null
                        ? 'Mux'
                        : 'encoder.start',
              },
              {
                label: 'CODE',
                value:
                  failure === 'output'
                    ? 'OUTPUT_NOT_WRITABLE'
                    : failure === 'audio'
                      ? 'AUDIO_UNAVAILABLE'
                      : failure === null
                        ? '0x80004005'
                        : 'ENCODER_UNAVAILABLE',
              },
              { label: 'FORMAT', value: 'MKV · AV1 · Opus' },
              {
                label: 'DETAIL',
                value: failure === null ? 'MKV requires AV1, H.264, or HEVC' : summary,
              },
            ]}
          />
        </Disclosure>
        {canSend && (
          <p className="aux-report-copy">
            {text(
              'Sendet nur Fehlerphase, Code sowie Codec und Container, niemals Dateipfade, Ordnernamen oder Aufnahmeinhalte.',
              'Sends the error phase, code, and codec/container only — never file paths, folder names, or recording content.',
            )}
          </p>
        )}
      </NativeOverlayCard>
    </Editable>
  );
}

export function WhatsNewOverlay({
  scenario = 'whats-new',
  onDismiss,
}: {
  scenario?: string;
  onDismiss?: () => void;
}) {
  const text = useText();
  const postUpdate = scenario.includes('post-update');
  const [shown, setShown] = useState(true),
    [showAfter, setShowAfter] = useState(true);
  const close = () => {
    setShown(false);
    onDismiss?.();
  };
  if (!shown)
    return (
      <div className="aux-overlay-result" role="status">
        {text('Versionshinweise geschlossen', 'Release notes closed')}
      </div>
    );
  return (
    <Editable
      id="whats-new.root"
      name="WhatsNewOverlay"
      source="app/quick/ExoSnap/Quick/WhatsNewOverlay.qml"
      className="aux-modal-stage"
      container
    >
      <NativeOverlayCard
        subtitle={text('Release-Informationen', 'RELEASE NOTES')}
        title={text('Neuerungen', "What's new")}
        hint={
          postUpdate
            ? text(
                'Sie sind jetzt auf dem neuesten Stand. Das hat sich geändert.',
                "You're now up to date. Here's what changed.",
              )
            : text(
                'Alle Releases dieses Kanals, neueste zuerst.',
                'Everything shipped on this channel, newest first.',
              )
        }
        onDismiss={close}
        persistent={
          postUpdate ? (
            <Checkbox
              label={text(
                'Release-Informationen nach Updates anzeigen',
                'Show release notes after updates',
              )}
              checked={showAfter}
              onChange={setShowAfter}
            />
          ) : undefined
        }
        actions={
          <>
            <a
              className="exo-button"
              data-quiet="true"
              href="https://github.com/Exoridus/exosnap/releases"
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="external-link" size={16} />
              {text('Alle Releases', 'All releases')}
            </a>
            <span className="exo-spacer" />
            <Button tone="primary" onClick={close}>
              {postUpdate ? text('Verstanden', 'Got it') : text('Schließen', 'Close')}
            </Button>
          </>
        }
      >
        <section className="aux-release-note">
          <h3>
            <a
              href="https://github.com/Exoridus/exosnap/releases/tag/v0.9.1"
              target="_blank"
              rel="noreferrer"
            >
              v0.9.1
            </a>
          </h3>
          <h4>Fixed</h4>
          <ul>
            <li>The preview no longer freezes when the window crosses a monitor boundary.</li>
            <li>
              Recording start is blocked while a diagnostic blocker is standing, instead of failing
              a few seconds later in the encoder with an HRESULT nobody can act on.
            </li>
            <li>
              <code>Merge with above</code> now survives a container change.
            </li>
          </ul>
          <p>
            See the{' '}
            <a href="https://github.com/Exoridus/exosnap" target="_blank" rel="noreferrer">
              capture notes
            </a>{' '}
            for the measurements.
          </p>
        </section>
        <section className="aux-release-note">
          <h3>
            <a
              href="https://github.com/Exoridus/exosnap/releases/tag/v0.9.0"
              target="_blank"
              rel="noreferrer"
            >
              v0.9.0
            </a>
          </h3>
          <h4>Added</h4>
          <ul>
            <li>One visual language across all five destinations.</li>
            <li>Modals that keep the keyboard.</li>
          </ul>
          <h4>Changed</h4>
          <ul>
            <li>The Device tab is gone; the adapter cards moved to Diagnostics.</li>
          </ul>
        </section>
      </NativeOverlayCard>
    </Editable>
  );
}
