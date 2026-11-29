import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Brand, Button, Dialog, Tabs } from '../components';
import { NotificationCenter } from '../components/Notifications';
import { SourceConfidence, recorderConfidenceIndicators } from '../components/SourceConfidence';
import { Editable } from '../inspector/Editable';
import { useT, useText } from '../locales';
import { useEnvironment } from '../workflows/environment';
import { Recorder } from './Recorder';
import { Editor } from './Editor';
import { Settings } from './Settings';
import { About, Diagnostics, Logs } from './Auxiliary';
import { useCompactBrand } from './useCompactBrand';
import './shell.css';
import { createRecorder, recorderReducer, type RecorderAction } from '../mocks/recorder';
import { createEditorState, editorReducer } from '../mocks/editor';
import { createSettingsState } from '../mocks/settings';
import { createLedgerSession, ledgerSessionReducer } from '../mocks/ledger';
import {
  createNotifications,
  notificationActionLabels,
  notificationsReducer,
  type NotificationActionRequest,
} from '../mocks/notifications';
export type Surface = 'record' | 'edit' | 'settings' | 'diagnostics' | 'logs' | 'about';
function shellNotifications(scenario: string) {
  return {
    ...createNotifications(scenario === 'notification-hub-many' ? 'many' : 'empty'),
    hubOpen: scenario === 'notification-hub' || scenario === 'notification-hub-many',
  };
}
export function AppShell({
  surface: initialSurface = 'record',
  scenario = 'ready',
}: {
  surface?: Surface;
  scenario?: string;
}) {
  const t = useT(),
    text = useText(),
    environment = useEnvironment();
  const [surface, setSurface] = useState<Surface>(initialSurface);
  const [minimized, setMinimized] = useState(false);
  const [closed, setClosed] = useState(false);
  const brandRef = useRef<HTMLSpanElement>(null);
  const compactBrand = useCompactBrand(brandRef, !closed);
  const [notifications, dispatchNotifications] = useReducer(
    notificationsReducer,
    scenario,
    shellNotifications,
  );
  const [notificationDetail, setNotificationDetail] = useState<NotificationActionRequest | null>(
    null,
  );
  const completedRecordings = useRef(0);
  const [maximized, setMaximized] = useState(false);
  const [ledger, dispatchLedger] = useReducer(ledgerSessionReducer, scenario, createLedgerSession);
  const contentRef = useRef<HTMLDivElement>(null);
  const destinationFocus = useRef<'audio' | 'playhead' | null>(null);
  useEffect(() => {
    dispatchLedger({ type: 'reset', scenario });
  }, [initialSurface, scenario]);
  useEffect(() => {
    const selector =
      destinationFocus.current === 'audio' && surface === 'settings'
        ? '[data-editable-id="settings.audio"] button'
        : destinationFocus.current === 'playhead' && surface === 'edit'
          ? '.editor-time-field input'
          : null;
    if (!selector) return;
    const target = contentRef.current?.querySelector<HTMLElement>(selector);
    if (!target) return;
    target.scrollIntoView?.({ block: 'nearest' });
    target.focus({ preventScroll: true });
    destinationFocus.current = null;
  }, [surface, minimized]);
  const [settings, setSettings] = useState(() => createSettingsState(scenario));
  useEffect(() => {
    setSettings(createSettingsState(scenario));
  }, [initialSurface, scenario]);
  const [recording, reduceRecording] = useReducer(
    recorderReducer,
    initialSurface === 'record' ? scenario : 'ready',
    createRecorder,
  );
  const currentRecording = useRef(recording);
  currentRecording.current = recording;
  const dispatchRecording = useCallback((action: RecorderAction) => {
    const before = currentRecording.current;
    const after = recorderReducer(before, action);
    currentRecording.current = after;
    reduceRecording(action);
    // A real simulation transition produces the event. Loading a completed preset
    // or navigating between surfaces must never manufacture another saved result.
    if (action.type === 'stop' && before.status !== 'completed' && after.status === 'completed') {
      const sequence = ++completedRecordings.current;
      dispatchNotifications({
        type: 'record',
        event: {
          type: 'Saved',
          origin: 'simulation',
          title: { de: 'Aufnahme gespeichert', en: 'Recording saved' },
          body: `Recording ${sequence}.mkv`,
          action: 'Edit',
          secondaryAction: 'OpenFolder',
          payload: `simulated-recording-${sequence}`,
        },
      });
    }
  }, []);
  const [editorState, dispatchEditor] = useReducer(
    editorReducer,
    initialSurface === 'edit' ? scenario : 'edit-default',
    createEditorState,
  );
  useEffect(() => {
    dispatchEditor({
      type: 'LOAD',
      scenario: initialSurface === 'edit' ? scenario : 'edit-default',
    });
  }, [initialSurface, scenario]);
  useEffect(() => {
    if (!editorState.playing) return;
    const timer = window.setInterval(() => dispatchEditor({ type: 'TICK', delta: 0.1 }), 100);
    return () => window.clearInterval(timer);
  }, [editorState.playing]);
  useEffect(() => {
    if (editorState.exportJob.status !== 'running') return;
    const timer = window.setInterval(() => dispatchEditor({ type: 'EXPORT_TICK', delta: 3 }), 240);
    return () => window.clearInterval(timer);
  }, [editorState.exportJob.status]);
  useEffect(() => {
    dispatchRecording({ type: 'load', scenario: initialSurface === 'record' ? scenario : 'ready' });
  }, [initialSurface, scenario]);
  useEffect(() => {
    completedRecordings.current = 0;
    dispatchNotifications({
      type: 'reset',
      scenario: scenario === 'notification-hub-many' ? 'many' : 'empty',
      open: scenario === 'notification-hub' || scenario === 'notification-hub-many',
    });
    setNotificationDetail(null);
  }, [initialSurface, scenario]);
  useEffect(() => {
    if (recording.status !== 'recording' && recording.status !== 'countdown') return;
    const timer = window.setInterval(
      () => dispatchRecording({ type: 'tick', milliseconds: 250 }),
      250,
    );
    return () => window.clearInterval(timer);
  }, [recording.status]);
  useEffect(() => {
    setSurface(initialSurface);
  }, [initialSurface]);
  useEffect(() => {
    environment.setReference(
      surface,
      initialSurface === surface
        ? scenario
        : surface === 'edit'
          ? 'edit-default'
          : surface === 'about'
            ? 'default'
            : 'ready',
    );
  }, [surface, scenario, initialSurface, environment.setReference]);
  const routeNotification = (request: NotificationActionRequest) => {
    if (request.action === 'Edit') {
      setSurface('edit');
      setMinimized(false);
    } else if (request.action === 'OpenDiagnostics') {
      setSurface('diagnostics');
      setMinimized(false);
    } else if (['ChangeFolder', 'OpenUpdate', 'OpenHotkeys'].includes(request.action)) {
      setSurface('settings');
      setMinimized(false);
    } else {
      // The browser fixture has no native filesystem, recovery manager or report sender.
      // Show a concrete local outcome rather than claiming those actions took place.
      dispatchNotifications({ type: 'close' });
      setNotificationDetail(request);
    }
  };
  const closeNotificationDetail = () => {
    setNotificationDetail(null);
    dispatchNotifications({ type: 'open' });
  };
  if (closed)
    return (
      <div className="window-closed">
        <Brand />
        <p>
          {text('Das simulierte Fenster wurde geschlossen.', 'The simulated window was closed.')}
        </p>
        <Button onClick={() => setClosed(false)} tone="primary">
          {text('ExoSnap öffnen', 'Open ExoSnap')}
        </Button>
      </div>
    );
  return (
    <Editable
      id="app.shell"
      name="AppShell"
      source="app/quick/ExoSnap/Quick/AppShell.qml"
      layout="flex"
      container
      className="app-shell"
    >
      <Editable
        id="app.chrome"
        name="WindowChrome"
        source="app/quick/ExoSnap/Quick/AppShell.qml"
        layout="flex"
        container
        className="app-titlebar"
      >
        <Editable
          id="app.brand"
          name="ExoBrandWordmark"
          className={`app-brand${compactBrand ? ' app-brand-compact' : ''}`}
        >
          <span className="app-brand-viewport">
            <Brand
              spanRef={brandRef}
              state={
                recording.status === 'recording' || recording.status === 'countdown'
                  ? 'recording'
                  : recording.status === 'paused' || recording.status === 'recovery'
                    ? 'paused'
                    : recording.status === 'failed'
                      ? 'error'
                      : 'idle'
              }
            />
          </span>
        </Editable>
        <Tabs
          value={surface === 'logs' ? 'diagnostics' : surface}
          options={(['record', 'edit', 'settings', 'diagnostics', 'about'] as const).map(
            (value) => ({ value, label: t(value) }),
          )}
          onChange={(value) => {
            setSurface(value as Surface);
            setMinimized(false);
          }}
        />
        <span className="exo-spacer" />
        <div className="app-device-status">
          <Editable
            id="app.source-confidence"
            name="SourceConfidence"
            source="app/quick/ExoSnap/Quick/SourceConfidence.qml"
          >
            <SourceConfidence indicators={recorderConfidenceIndicators(recording, text)} />
          </Editable>
          <span className="app-ready" data-status={recording.status}>
            <i />
            {recording.status === 'recording'
              ? t('recording')
              : recording.status === 'paused'
                ? t('paused')
                : recording.status === 'failed'
                  ? text('Fehler', 'Error')
                  : t('ready')}
          </span>
        </div>
        <NotificationCenter
          id="app.notifications"
          state={notifications}
          dispatch={dispatchNotifications}
          onAction={routeNotification}
        />
        <div className="window-controls">
          <button
            type="button"
            aria-label={text('Minimieren', 'Minimize')}
            onClick={() => setMinimized(!minimized)}
          >
            <span className="chrome-minimize" />
          </button>
          <button
            type="button"
            aria-label={text('Maximieren', 'Maximize')}
            onClick={() => {
              setMaximized(!maximized);
              environment.setViewport(maximized ? 1280 : 1600, maximized ? 800 : 900);
            }}
          >
            <span className="chrome-maximize" />
          </button>
          <button
            className="chrome-close"
            type="button"
            aria-label={text('Fenster schließen', 'Close window')}
            onClick={() => setClosed(true)}
          >
            <span>×</span>
          </button>
        </div>
      </Editable>
      <Dialog
        open={notificationDetail !== null}
        title={
          notificationDetail
            ? text(
                notificationActionLabels[notificationDetail.action].de,
                notificationActionLabels[notificationDetail.action].en,
              )
            : ''
        }
        onClose={closeNotificationDetail}
        footer={<Button onClick={closeNotificationDetail}>{t('close')}</Button>}
      >
        <p>
          {notificationDetail && ['OpenFolder', 'ShowFile'].includes(notificationDetail.action)
            ? text(
                'Diese Aufnahme ist simuliert. Es wurde keine Datei auf dem Computer erstellt.',
                'This recording is simulated. No file was created on this computer.',
              )
            : text(
                'Diese Beispielaktion ändert keine Dateien oder Systemeinstellungen und sendet keinen Bericht. Der Eintrag bleibt im Verlauf erhalten.',
                'This example action does not change files or system settings or send a report. Its entry remains in the history.',
              )}
        </p>
      </Dialog>
      {minimized ? (
        <div className="window-closed">
          <Brand />
          <Button onClick={() => setMinimized(false)}>
            {text('Fenster wiederherstellen', 'Restore window')}
          </Button>
        </div>
      ) : (
        <div ref={contentRef} className="app-content" key={`${surface}:${scenario}`}>
          {surface === 'record' ? (
            <Recorder
              scenario={initialSurface === surface ? scenario : 'ready'}
              onEdit={() => setSurface('edit')}
              state={recording}
              dispatch={dispatchRecording}
            />
          ) : surface === 'edit' ? (
            <Editor
              scenario={initialSurface === surface ? scenario : 'edit-default'}
              state={editorState}
              dispatch={dispatchEditor}
              manageClock={false}
            />
          ) : surface === 'settings' ? (
            <Settings
              scenario={scenario}
              onGlobalsChange={environment.setGlobals}
              state={settings}
              onStateChange={setSettings}
            />
          ) : surface === 'diagnostics' ? (
            <Diagnostics
              scenario={scenario}
              ledgerState={ledger}
              dispatchLedger={dispatchLedger}
              onOpenAt={(startMs) => {
                if (!Number.isFinite(startMs)) return;
                dispatchEditor({ type: 'STOP' });
                dispatchEditor({ type: 'SEEK', time: Math.max(0, startMs) / 1000 });
                destinationFocus.current = 'playhead';
                setMinimized(false);
                setSurface('edit');
              }}
              onAssistedFix={(fixId) => {
                if (fixId !== 'fix.audio.check_devices') return;
                destinationFocus.current = 'audio';
                setMinimized(false);
                setSurface('settings');
              }}
            />
          ) : surface === 'logs' ? (
            <div className="logs-page">
              <Logs />
            </div>
          ) : (
            <About />
          )}
        </div>
      )}
    </Editable>
  );
}
