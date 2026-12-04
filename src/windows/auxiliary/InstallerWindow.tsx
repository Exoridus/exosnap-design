import { useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import { Button, Checkbox, Icon, IconButton } from '../../components';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import { useEnvironment } from '../../workflows/environment';
import { useDevelopmentTarget } from '../../targets/development';
import licenseText from '../../../LICENSE?raw';
import { AuxiliaryPopup } from './AuxiliaryPopup';
import {
  createInstaller,
  installerCloseEnabled,
  installerDecision,
  installerElevationRequired,
  installerReducer,
  installerWorking,
  type InstallerKind,
  type InstallerState,
} from './installer';
import './auxiliary-native.css';

type Text = (de: string, en: string) => string;
interface InstallerCopy {
  title: string;
  detail: string;
  primary?: string;
  secondary?: string;
  tone?: 'neutral' | 'success' | 'warning' | 'error';
}
function setupCopy(state: InstallerState, text: Text): InstallerCopy {
  const uninstall = state.operation === 'uninstall',
    repair = state.operation === 'repair';
  const development = state.development;
  const scopeDescription = development
    ? [
        development.scope === 'machine'
          ? text('Für alle Benutzer dieses Computers.', 'For everyone on this computer.')
          : text('Für dein Windows-Konto.', 'For your Windows account.'),
        development.runtimeRequired
          ? text(
              'Die enthaltene Microsoft Visual C++ Runtime erfordert die Zustimmung eines Administrators, bevor ExoSnap installiert werden kann.',
              'The included Microsoft Visual C++ Runtime requires administrator approval before ExoSnap can be installed.',
            )
          : '',
        development.scope === 'user' && !development.installedVersion
          ? text(
              'Für alle Benutzer verwende den separaten Download Setup-AllUsers.exe.',
              'For all users, run the separate Setup-AllUsers.exe download.',
            )
          : '',
      ]
        .filter(Boolean)
        .join(' ')
    : '';
  switch (state.page) {
    case 'install':
      return {
        title: development?.installedVersion
          ? text('ExoSnap aktualisieren', 'Update ExoSnap')
          : text('ExoSnap installieren', 'Install ExoSnap'),
        detail: development
          ? scopeDescription
          : text(
              'Für alle Benutzer dieses Computers. Alles für die Installation ist enthalten.',
              'For everyone on this computer. Everything Setup needs is included.',
            ),
        primary: development?.installedVersion
          ? text('Aktualisieren', 'Update')
          : text('Installieren', 'Install'),
        secondary: text('Abbrechen', 'Cancel'),
      };
    case 'manage':
      return {
        title: text('ExoSnap verwalten', 'Manage ExoSnap'),
        detail: development?.runtimeRequired ? scopeDescription : '',
        secondary: text('Schließen', 'Close'),
      };
    case 'uninstall':
    case 'uninstall-data':
      return {
        title: text('ExoSnap deinstallieren', 'Uninstall ExoSnap'),
        detail: text(
          'Entfernt die App, ihren Startmenüeintrag und ihre Verknüpfung. Aufnahmen und exportierte Dateien bleiben immer erhalten.',
          'Removes the app, its Start menu entry and its shortcut. Recordings and exported files are never touched.',
        ),
        primary: state.removeUserData
          ? text('Deinstallieren und Daten löschen', 'Uninstall and delete data')
          : text('Deinstallieren', 'Uninstall'),
        secondary: text('Zurück', 'Back'),
      };
    case 'checking':
      return { title: text('Installation wird geprüft', 'Checking installation'), detail: '' };
    case 'progress':
    case 'protected':
      return {
        title: uninstall
          ? text('ExoSnap wird deinstalliert', 'Uninstalling ExoSnap')
          : repair
            ? text('ExoSnap wird repariert', 'Repairing ExoSnap')
            : text('ExoSnap wird installiert', 'Installing ExoSnap'),
        detail: state.cancelling
          ? text(
              'Abbruch läuft. Es wird gewartet, bis Windows Installer sicher beendet werden kann.',
              'Cancelling. Waiting for Windows Installer to finish safely.',
            )
          : state.page === 'protected'
            ? text(
                'Wird abgeschlossen. Dieser Schritt kann nicht unterbrochen werden.',
                "Finishing up. This step can't be interrupted.",
              )
            : development && state.progress === 0
              ? text(
                  'Dieser Schritt kann nicht unterbrochen werden.',
                  "This step can't be interrupted.",
                )
              : development?.runtimeRequired && state.progress < 40
                ? text(
                    'Microsoft Visual C++ Runtime wird vorbereitet',
                    'Preparing Microsoft Visual C++ Runtime',
                  )
                : text('Programmdateien werden vorbereitet', 'Preparing program files'),
        secondary: installerCloseEnabled(state) ? text('Abbrechen', 'Cancel') : undefined,
      };
    case 'success':
      return {
        title: repair
          ? text('ExoSnap wurde repariert', 'ExoSnap was repaired')
          : text('ExoSnap ist installiert', 'ExoSnap is installed'),
        detail: text('Du findest ExoSnap im Startmenü.', "You'll find it in the Start menu."),
        tone: 'success',
        primary: text('ExoSnap starten', 'Launch ExoSnap'),
        secondary: text('Schließen', 'Close'),
      };
    case 'removed':
      return {
        title: text('ExoSnap wurde deinstalliert', 'ExoSnap was uninstalled'),
        detail: state.removeUserData
          ? text(
              'Deine ExoSnap-Daten wurden gelöscht. Aufnahmen wurden beibehalten.',
              'Your ExoSnap data was deleted. Recordings were kept.',
            )
          : text(
              'Deine ExoSnap-Daten und Aufnahmen wurden beibehalten.',
              'Your ExoSnap data and recordings were kept.',
            ),
        secondary: text('Schließen', 'Close'),
      };
    case 'reboot':
      return {
        title: text('Zum Abschließen neu starten', 'Restart to finish'),
        detail: text(
          'Starte Windows neu, um den Vorgang abzuschließen.',
          'Restart Windows to complete the operation.',
        ),
        tone: 'warning',
        primary: text('Jetzt neu starten', 'Restart now'),
        secondary: text('Später', 'Later'),
      };
    case 'failure':
      return {
        title: text('Setup wurde nicht abgeschlossen', "Setup didn't complete"),
        detail: development?.failure
          ? text(
              'Windows Installer wurde mit Fehler 1638 beendet.',
              'Windows Installer stopped with error 1638.',
            )
          : text(
              'Windows Installer wurde mit Fehler 1603 beendet.',
              'Windows Installer stopped with error 1603.',
            ),
        tone: 'error',
        secondary: text('Schließen', 'Close'),
      };
    case 'cancelled':
      return {
        title: text('Setup wurde abgebrochen', 'Setup was cancelled'),
        detail: development?.declined
          ? text(
              'Die Administratorzustimmung wurde abgelehnt. Setup wurde beendet.',
              'Administrator approval was declined. Setup stopped.',
            )
          : text(
              'Setup wurde beendet. Aufnahmen und exportierte Dateien wurden beibehalten.',
              'Setup stopped. Recordings and exported files were kept.',
            ),
        secondary: text('Schließen', 'Close'),
      };
    default:
      return {
        title: text('Szenario nicht verfügbar', 'Scenario unavailable'),
        detail: text(
          'Wähle einen registrierten Setup-Zustand.',
          'Choose a registered Setup state.',
        ),
        secondary: text('Schließen', 'Close'),
      };
  }
}
function updaterCopy(state: InstallerState, text: Text): InstallerCopy {
  if (state.page === 'amber' && state.development?.failure === 'uac-declined')
    return {
      title: text(
        'Administratorzustimmung wurde abgebrochen',
        'Administrator approval was canceled',
      ),
      detail: text(
        'Deine aktuelle Version 0.11.0 ist unverändert und funktioniert weiterhin.',
        'Your current version 0.11.0 is unchanged and still works.',
      ),
      primary: text('Erneut versuchen', 'Retry'),
      secondary: text('Schließen', 'Close'),
      tone: 'warning',
    };
  switch (state.page) {
    case 'package-manager':
      return {
        title: text(
          'Diese Installation mit ihrem Paketmanager aktualisieren',
          'Update this installation with its package manager',
        ),
        detail: text(
          'Es wurde nichts installiert oder geändert.',
          'Nothing was installed or changed.',
        ),
        primary: text('Schließen', 'Close'),
        tone: 'warning',
      };
    case 'idle':
      return {
        title: text('Bereit zur Suche nach Updates', 'Ready to check for updates'),
        detail: text(
          'Ohne Ihre Zustimmung wird nichts heruntergeladen oder installiert.',
          'Nothing is downloaded or installed until you say so.',
        ),
        primary: text('Nach Updates suchen', 'Check for updates'),
        secondary: text('Schließen', 'Close'),
      };
    case 'checking':
      return {
        title: text('Update wird vorbereitet', 'Preparing update'),
        detail: text('Updater wird vorbereitet.', 'Getting the updater ready.'),
      };
    case 'available':
      return {
        title: text('Version 0.9.0-rc5 ist verfügbar', 'Version 0.9.0-rc5 is available'),
        detail: text(
          'Das Update wird heruntergeladen und geprüft, bevor etwas ersetzt wird.',
          'The update is downloaded and verified before anything is replaced.',
        ),
        primary: text('Update herunterladen', 'Download update'),
        secondary: text('Schließen', 'Close'),
      };
    case 'ready':
      return {
        title: text(
          'Version 0.9.0-rc5 ist zur Installation bereit',
          'Version 0.9.0-rc5 is ready to install',
        ),
        detail: text(
          'Das signierte Paket wurde heruntergeladen und sein Hash geprüft.',
          'The signed package was downloaded and its hash checked.',
        ),
        primary: text('Jetzt installieren', 'Install now'),
        secondary: text('Schließen', 'Close'),
      };
    case 'uptodate':
      return {
        title: text('EXOSNAP IST AKTUELL', 'ExoSnap is up to date'),
        detail: text(
          'Version 0.9.0-rc4 ist die neueste Version auf diesem Kanal.',
          'Version 0.9.0-rc4 is the newest release on this channel.',
        ),
        tone: 'success',
        primary: text('Erneut prüfen', 'Check again'),
        secondary: text('Schließen', 'Close'),
      };
    case 'download':
    case 'reinstall':
      return {
        title:
          state.page === 'reinstall'
            ? text('Update wird erneut heruntergeladen', 'Downloading update again')
            : text('Update wird heruntergeladen', 'Downloading update'),
        detail:
          state.page === 'reinstall'
            ? text('64,0 von 100,0 MB', '64.0 of 100.0 MB')
            : text('38,0 von 100,0 MB', '38.0 of 100.0 MB'),
      };
    case 'progress':
    case 'repair':
    case 'verifying':
      return {
        title:
          state.page === 'repair'
            ? text('ExoSnap wird repariert', 'Repairing ExoSnap')
            : state.page === 'verifying'
              ? text('Installation wird geprüft', 'Verifying installation')
              : text('Neue Dateien werden installiert', 'Installing new files'),
        detail: text(
          'Dieser Schritt kann nicht unterbrochen werden.',
          "This step can't be interrupted.",
        ),
      };
    case 'success':
      return {
        title: state.development
          ? text('Version 0.12.0 ist bereit', 'Version 0.12.0 is ready')
          : text('Version 0.9.0-rc5 ist bereit', 'Version 0.9.0-rc5 is ready'),
        detail: text('ExoSnap startet automatisch.', 'ExoSnap is starting automatically.'),
        tone: 'success',
        secondary: text('Schließen', 'Close'),
      };
    case 'green':
      return {
        title: text(
          'Update abgeschlossen — Version 0.9.0-rc5 ist bereit',
          'Update complete — version 0.9.0-rc5 is ready',
        ),
        detail: text(
          'Version 0.9.0-rc5 ist installiert und kann manuell gestartet werden.',
          'Version 0.9.0-rc5 is installed and can be started manually.',
        ),
        tone: 'success',
        primary: text('ExoSnap öffnen', 'Open ExoSnap'),
        secondary: text('Schließen', 'Close'),
      };
    case 'reboot':
      return {
        title: text('Zum Abschließen neu starten', 'Restart to finish'),
        detail: text(
          'Version 0.9.0-rc4 funktioniert bis zum Neustart von Windows weiter.',
          'Version 0.9.0-rc4 keeps working until you restart Windows.',
        ),
        tone: 'success',
        primary: text('Schließen', 'Close'),
      };
    case 'unknown':
    case 'repair-failed':
      return {
        title:
          state.page === 'unknown'
            ? text('Installationszustand unbekannt', 'Installation state unknown')
            : text('Reparatur nicht abgeschlossen', "Repair didn't complete"),
        detail:
          state.page === 'unknown'
            ? text(
                'Windows Installer hat das Ergebnis nicht bestätigt. Reparieren Sie ExoSnap, bevor Sie es verwenden.',
                "Windows Installer didn't confirm the result. Repair ExoSnap before you use it.",
              )
            : text(
                'Die Installation ist weiterhin unbestätigt. Reparieren Sie ExoSnap, bevor Sie es verwenden.',
                'The installation is still unconfirmed. Repair ExoSnap before you use it.',
              ),
        tone: 'error',
        primary: text('ExoSnap reparieren', 'Repair ExoSnap'),
      };
    case 'red':
      return {
        title: text('Update-Prüfung fehlgeschlagen', 'Update verification failed'),
        detail: text(
          'Deine vorherige Version 0.9.0-rc4 wurde wiederhergestellt und ist startbereit.',
          'Your previous version 0.9.0-rc4 was restored and is ready to run.',
        ),
        tone: 'error',
        primary: text('Erneut versuchen', 'Retry'),
        secondary: text('Schließen', 'Close'),
      };
    case 'long':
    case 'amber':
      return {
        title: text('Update konnte nicht installiert werden', "Couldn't install the update"),
        detail: text(
          'Deine aktuelle Version 0.9.0-rc4 ist unverändert und funktioniert weiterhin.',
          'Your current version 0.9.0-rc4 is unchanged and still works.',
        ),
        tone: 'warning',
        primary: text('Erneut versuchen', 'Retry'),
        secondary: text('Schließen', 'Close'),
      };
    case 'cancelled':
      return {
        title: text('Update abgebrochen', 'Update canceled'),
        detail: text(
          'Ihre installierte Version bleibt unverändert.',
          'Your installed version is unchanged.',
        ),
        primary: text('Schließen', 'Close'),
      };
    default:
      return {
        title: text('Szenario nicht verfügbar', 'Scenario unavailable'),
        detail: text(
          'Wähle einen registrierten Updater-Zustand.',
          'Choose a registered Updater state.',
        ),
        secondary: text('Schließen', 'Close'),
      };
  }
}

export function SetupProgress({
  value,
  indeterminate,
  label,
}: {
  value: number;
  indeterminate?: boolean;
  label: string;
}) {
  return (
    <div
      className="aux-progress"
      data-indeterminate={indeterminate || undefined}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : value}
    >
      <span style={{ width: `${value}%` }} />
    </div>
  );
}

export function InstallerWindow(props: { kind: InstallerKind; scenario: string }) {
  const development = useDevelopmentTarget();
  return <InstallerSession key={String(development)} {...props} development={development} />;
}

function InstallerSession({
  kind,
  scenario,
  development,
}: {
  kind: InstallerKind;
  scenario: string;
  development: boolean;
}) {
  const text = useText();
  const [state, dispatch] = useReducer(installerReducer, undefined, () =>
    createInstaller(kind, scenario, development),
  );
  const { setReference, setViewport } = useEnvironment();
  const appliedHeight = useRef<number | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const decision = installerDecision(state),
    working = installerWorking(state),
    closeEnabled = installerCloseEnabled(state);
  const indeterminate =
    state.page === 'checking' ||
    state.page === 'repair' ||
    !!(state.development && state.kind === 'setup' && working && state.progress === 0);
  const copy = kind === 'setup' ? setupCopy(state, text) : updaterCopy(state, text);
  const failed =
    kind === 'setup'
      ? state.page === 'failure'
      : ['amber', 'red', 'unknown', 'repair-failed', 'long'].includes(state.page);
  useEffect(() => {
    setReference(kind, state.page);
  }, [kind, state.page, setReference]);
  useEffect(() => {
    if (state.development && decision) return;
    const height = decision ? 300 : 176;
    if (appliedHeight.current !== height) {
      appliedHeight.current = height;
      setViewport(480, height);
    }
  }, [decision, setViewport, state.development]);
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!state.development || !decision || !body) return;
    const measure = () => {
      // Body and direct children share the positioned installer as their offset parent.
      // Layout offsets exclude the Workbench's Fit transform and its rounding error.
      const contentHeight = Math.max(
        0,
        ...Array.from(body.children).map((child) => {
          const element = child as HTMLElement;
          return element.offsetTop + element.offsetHeight - body.offsetTop;
        }),
      );
      const height = Math.max(300, Math.ceil(40 + 22 + contentHeight + 14 + 32 + 16 + 2));
      if (appliedHeight.current !== height) {
        appliedHeight.current = height;
        setViewport(480, height);
      }
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(body);
    return () => observer?.disconnect();
  }, [decision, copy.detail, state.development, setViewport]);
  useEffect(() => {
    if (!state.advance) return;
    const timer = window.setInterval(() => dispatch({ type: 'tick' }), 600);
    return () => window.clearInterval(timer);
  }, [state.advance]);
  const secondary = () => dispatch({ type: 'secondary' });
  const title = kind === 'setup' ? 'ExoSnap Setup' : 'ExoSnap Updater';
  const version = state.development
    ? kind === 'updater'
      ? '0.11.0 → 0.12.0'
      : state.development.upgrading
        ? state.development.installedVersion + ' → 0.12.0'
        : decision && state.development.installedVersion
          ? text(
              state.development.installedVersion + ' installiert',
              state.development.installedVersion + ' installed',
            )
          : '0.12.0'
    : kind === 'setup'
      ? ['manage', 'uninstall', 'uninstall-data'].includes(state.page)
        ? text('0.11.0 installiert', '0.11.0 installed')
        : '0.11.0'
      : state.page === 'long'
        ? '0.10.0-rc1+20261001.abcdef123456.windows-x64-portable → 0.10.0-rc2+20261015.fedcba654321.windows-x64-portable'
        : ['idle', 'checking', 'uptodate'].includes(state.page)
          ? '0.9.0-rc4'
          : '0.9.0-rc4 → 0.9.0-rc5';
  if (state.closed || state.minimized)
    return (
      <div className="aux-closed" role="status">
        <p>
          {state.minimized
            ? text('Fenster minimiert', 'Window minimized')
            : text('Fenster geschlossen', 'Window closed')}
        </p>
        <Button onClick={() => dispatch({ type: 'restore' })}>
          {text('Wieder öffnen', 'Reopen')}
        </Button>
      </div>
    );
  return (
    <Editable
      id={`${kind}.root`}
      name={kind === 'setup' ? 'SetupMain' : 'UpdaterMain'}
      source={`apps/${kind}/quick/${kind === 'setup' ? 'Setup' : 'Updater'}Main.qml`}
      container
      className="aux-installer"
    >
      <section
        role="region"
        aria-label={title}
        className="aux-installer-content"
        data-kind={kind}
        data-page={state.page}
        data-decision={decision || undefined}
        data-development={state.development ? '0.12' : undefined}
        onKeyDown={(event) => {
          if (event.defaultPrevented || state.popup) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            secondary();
          }
          if (event.key === 'Enter' && event.target === event.currentTarget) {
            event.preventDefault();
            dispatch({ type: 'primary' });
          }
        }}
        tabIndex={-1}
      >
        <Editable
          id={`${kind}.header`}
          name="ExoSetupHeader"
          source="app/quick/ExoSnap/Quick/ExoSetupHeader.qml"
          className="aux-installer-header"
        >
          <span className="aux-wordmark" aria-label="ExoSnap">
            exo<span>snap</span>
          </span>
          <i />
          <span>{kind === 'setup' ? 'Setup' : 'Updater'}</span>
          <code title={version}>{version}</code>
          <IconButton
            quiet
            icon="minus"
            label={text('Minimieren', 'Minimize')}
            onClick={() => dispatch({ type: 'minimize' })}
          />
          <IconButton
            quiet
            icon="close"
            label={
              kind === 'setup'
                ? text('Setup schließen', 'Close Setup')
                : closeEnabled
                  ? working
                    ? text('Update abbrechen und schließen', 'Cancel update and close')
                    : text('Updater schließen', 'Close updater')
                  : text(
                      'Schließen während des Updates nicht verfügbar',
                      'Close unavailable while updating',
                    )
            }
            disabled={!closeEnabled}
            onClick={() => dispatch({ type: 'close' })}
          />
        </Editable>
        <div className="aux-installer-body" ref={bodyRef}>
          <div className="aux-installer-heading">
            {!decision && !working && (
              <span className="aux-status-icon" data-tone={copy.tone ?? 'neutral'}>
                <Icon
                  name={
                    copy.tone === 'success'
                      ? 'check'
                      : copy.tone === 'error'
                        ? 'close'
                        : copy.tone === 'warning'
                          ? 'warning'
                          : 'info'
                  }
                  size={20}
                />
              </span>
            )}
            <h2 title={copy.title}>{copy.title}</h2>
            {working && indeterminate ? (
              <span className="aux-spinner" role="status" aria-label={copy.title} />
            ) : (
              working && (
                <code>
                  {kind === 'updater' ? `${text('Gesamt', 'Overall')}: ` : ''}
                  {state.progress}%
                </code>
              )
            )}
          </div>
          {working ? (
            <SetupProgress
              value={state.progress}
              indeterminate={indeterminate}
              label={copy.title}
            />
          ) : (
            copy.detail && <p className="aux-installer-detail">{copy.detail}</p>
          )}
          {state.page === 'install' && kind === 'setup' && (
            <>
              <div className="aux-install-path">
                <Icon name="folder" size={14} />
                <code
                  title={
                    state.development?.scope === 'user'
                      ? 'C:\\Users\\Example\\AppData\\Local\\Programs\\ExoSnap'
                      : 'C:\\Program Files\\ExoSnap'
                  }
                >
                  {state.development?.scope === 'user'
                    ? 'C:\\Users\\Example\\AppData\\Local\\Programs\\ExoSnap'
                    : 'C:\\Program Files\\ExoSnap'}
                </code>
              </div>
              <Checkbox
                label={text('Desktopverknüpfung erstellen', 'Create a desktop shortcut')}
                checked={state.desktopShortcut}
                onChange={(value) => dispatch({ type: 'shortcut', value })}
              />
            </>
          )}
          {kind === 'setup' && ['uninstall', 'uninstall-data'].includes(state.page) && (
            <div className="aux-delete-data">
              <Checkbox
                label={text('Auch meine ExoSnap-Daten löschen', 'Also delete my ExoSnap data')}
                checked={state.removeUserData}
                disabled={state.development?.canRemoveUserData === false}
                onChange={(value) => dispatch({ type: 'remove-data', value })}
              />
              <p>
                {state.development?.canRemoveUserData === false
                  ? text(
                      'Führe Setup ohne Administratorrechte aus, um deine lokalen ExoSnap-Daten zu entfernen.',
                      'Run Setup without administrator elevation to remove your local ExoSnap data.',
                    )
                  : text(
                      'Einstellungen, Voreinstellungen, Verlauf, Caches, Wiederherstellungsdaten, Protokolle und Absturzberichte. Das kann nicht rückgängig gemacht werden.',
                      "Settings, presets, history, caches, recovery data, logs and crash reports. This can't be undone.",
                    )}
              </p>
            </div>
          )}
          {kind === 'setup' && state.page === 'manage' && (
            <div className="aux-manage-actions">
              {[
                {
                  action: 'repair' as const,
                  icon: 'refresh' as const,
                  title: text('Reparieren', 'Repair'),
                  detail: text(
                    'Fehlende oder beschädigte Programmdateien ersetzen',
                    'Replace missing or damaged program files',
                  ),
                },
                {
                  action: 'uninstall' as const,
                  icon: 'trash' as const,
                  title: text('Deinstallieren', 'Uninstall'),
                  detail: text(
                    'ExoSnap von diesem Computer entfernen',
                    'Remove ExoSnap from this computer',
                  ),
                },
              ].map((item) => (
                <button
                  type="button"
                  key={item.action}
                  onClick={() => dispatch({ type: item.action })}
                >
                  <Icon name={item.icon} size={16} />
                  <span>
                    <strong>{item.title}</strong> <small>{item.detail}</small>
                  </span>
                  <Icon name="arrow-right" size={12} />
                </button>
              ))}
            </div>
          )}
        </div>
        <footer className="aux-installer-actions">
          {kind === 'setup' && state.page === 'install' && (
            <Button
              quiet
              size="compact"
              onClick={() => dispatch({ type: 'popup', popup: 'license' })}
            >
              {text('Lizenz anzeigen', 'View license')}
            </Button>
          )}
          {failed && (
            <Button
              quiet
              size="compact"
              onClick={() => dispatch({ type: 'popup', popup: 'details' })}
            >
              {text('Details', 'Details')}
            </Button>
          )}
          {working ? <p title={copy.detail}>{copy.detail}</p> : <span className="exo-spacer" />}
          {failed && (kind === 'setup' || ['unknown', 'repair-failed'].includes(state.page)) && (
            <Button quiet size="compact" onClick={() => dispatch({ type: 'open-log' })}>
              {text('Protokoll öffnen', 'Open log')}
            </Button>
          )}
          {kind === 'updater' && working && (
            <Button
              quiet
              size="compact"
              disabled={!closeEnabled}
              onClick={() => dispatch({ type: 'close' })}
            >
              {closeEnabled
                ? text('Update abbrechen', 'Cancel update')
                : text('Schließen', 'Close')}
            </Button>
          )}
          {copy.secondary && (
            <Button quiet={!!copy.primary || working} size="compact" onClick={secondary}>
              {copy.secondary}
            </Button>
          )}
          {copy.primary && (
            <Button
              tone={state.removeUserData && decision ? 'destructive' : 'primary'}
              size="compact"
              icon={installerElevationRequired(state) ? 'shield' : undefined}
              onClick={() => dispatch({ type: 'primary' })}
            >
              {copy.primary}
            </Button>
          )}
        </footer>
        {state.effect && (
          <div className="aux-effect" role="status">
            {state.effect === 'log'
              ? `${text('Synthetischer Log', 'Synthetic log')}: ${installerFailureDetail(state, text)}`
              : state.effect === 'restart'
                ? text('Neustart angefordert · Simulation', 'Restart requested · simulation')
                : text(
                    'ExoSnap-Start angefordert · Simulation',
                    'ExoSnap launch requested · simulation',
                  )}
          </div>
        )}
        {state.popup && (
          <AuxiliaryPopup
            title={
              state.popup === 'license'
                ? text('Lizenz', 'License')
                : state.popup === 'details'
                  ? text('Details', 'Details')
                  : kind === 'setup'
                    ? text('Setup abbrechen?', 'Cancel Setup?')
                    : text('Dieses Update abbrechen?', 'Cancel this update?')
            }
            className={
              state.popup === 'cancel'
                ? 'aux-popup-confirm'
                : state.popup === 'license'
                  ? 'aux-popup-license'
                  : ''
            }
            preferredFocus={
              state.popup === 'cancel' && kind === 'updater' ? '[data-keep-updating]' : undefined
            }
            onClose={() => dispatch({ type: 'dismiss-popup' })}
            actions={
              state.popup === 'cancel' ? (
                <>
                  {kind === 'setup' ? (
                    <>
                      <Button size="compact" onClick={() => dispatch({ type: 'dismiss-popup' })}>
                        {text('Fortfahren', 'Keep going')}
                      </Button>
                      <Button size="compact" onClick={() => dispatch({ type: 'confirm-cancel' })}>
                        {text('Setup abbrechen', 'Cancel Setup')}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        tone="destructive"
                        size="compact"
                        onClick={() => dispatch({ type: 'confirm-cancel' })}
                      >
                        {text('Update abbrechen', 'Cancel update')}
                      </Button>
                      <Button
                        tone="primary"
                        size="compact"
                        data-keep-updating
                        onClick={() => dispatch({ type: 'dismiss-popup' })}
                      >
                        {text('Update fortsetzen', 'Keep updating')}
                      </Button>
                    </>
                  )}
                </>
              ) : (
                <Button size="compact" onClick={() => dispatch({ type: 'dismiss-popup' })}>
                  {state.popup === 'license' ? text('Zurück', 'Back') : text('Schließen', 'Close')}
                </Button>
              )
            }
          >
            {state.popup === 'license' ? (
              <pre>{licenseText}</pre>
            ) : state.popup === 'details' ? (
              <pre>{installerDetails(state, copy, text)}</pre>
            ) : kind === 'updater' ? (
              <p>
                {text(
                  'Der Download- und Vorbereitungsfortschritt wird verworfen. Die installierte ExoSnap-Version bleibt unverändert.',
                  'Download and preparation progress will be discarded. Your installed ExoSnap version remains unchanged.',
                )}
              </p>
            ) : undefined}
          </AuxiliaryPopup>
        )}
      </section>
    </Editable>
  );
}

function installerFailureDetail(state: InstallerState, text: Text) {
  if (state.development?.failure === 'scope-conflict')
    return text(
      'ExoSnap ist für alle Benutzer installiert. Verwende Setup-AllUsers.exe.',
      'ExoSnap is installed for all users. Use Setup-AllUsers.exe.',
    );
  if (state.development?.failure === 'external-owner')
    return text(
      'Diese Installation wird von einem MSI-Installationsprogramm oder Paketmanager verwaltet. Verwende dieses Installationsprogramm zur Wartung.',
      'This installation is maintained by an MSI installer or package manager. Use that installer to maintain it.',
    );
  if (state.development?.failure === 'uac-declined')
    return text(
      'Bestätige beim erneuten Installationsversuch die Windows-Abfrage.',
      'Approve the Windows prompt when you retry the installation.',
    );
  if (state.kind === 'setup')
    return text(
      'Windows Installer wurde mit Fehler 1603 beendet.',
      'Windows Installer stopped with error 1603.',
    );
  return state.page === 'unknown'
    ? text(
        'Windows Installer wurde abgeschlossen, aber ExoSnap konnte die installierten Dateien nicht überprüfen.',
        "Windows Installer finished, but ExoSnap couldn't verify the installed files.",
      )
    : state.page === 'repair-failed'
      ? text(
          'Bestätigen Sie beim erneuten Installationsversuch die Windows-Abfrage.',
          'Approve the Windows prompt when you retry the installation.',
        )
      : state.page === 'red'
        ? text(
            'Die installierten Dateien entsprachen nicht dem signierten Release; der Austausch wurde rückgängig gemacht.',
            "The installed files didn't match the signed release, so the swap was undone.",
          )
        : state.page === 'long'
          ? 'Windows Installer returned 1603: the installation failed because a required file could not be replaced while another process still held it open; close every ExoSnap window and try again.'
          : text(
              'Die neuen Dateien konnten nicht installiert werden. Sie können es erneut versuchen.',
              "The new files couldn't be put in place. You can try again.",
            );
}

function installerDetails(state: InstallerState, copy: InstallerCopy, text: Text) {
  const detail = installerFailureDetail(state, text);
  if (state.kind === 'setup') return detail;
  const verifyFailed = ['red', 'unknown'].includes(state.page);
  const steps = [
    text('Update herunterladen', 'Downloading update'),
    text('Vorherige Version schließen', 'Closing previous version'),
    text('Neue Dateien installieren', 'Installing new files'),
    text('Installation überprüfen', 'Verifying installation'),
    text('ExoSnap starten', 'Launching ExoSnap'),
  ];
  return [
    copy.title,
    detail,
    copy.detail,
    ...steps.map(
      (label, index) =>
        `${label}, ${index < 2 || (verifyFailed && index === 2) ? text('fertig', 'done') : index === (verifyFailed ? 3 : 2) ? text('fehlgeschlagen', 'failed') : text('ausstehend', 'queued')}`,
    ),
  ].join('\n');
}
