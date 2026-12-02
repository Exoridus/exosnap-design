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
import { diagnosticsFixture } from './diagnostics/fixtures';
import {
  createDiagnosticsCollection,
  diagnosticsCollectionPending,
  diagnosticsCollectionReducer,
  type DiagnosticsAdminPolicy,
} from './diagnostics/collection';
import { useDevelopmentTarget } from '../targets/development';
import { useCompactBrand } from './useCompactBrand';
import './shell.css';
import { createRecorder, recorderReducer, type RecorderAction } from '../mocks/recorder';
import { createEditorState, editorReducer } from '../mocks/editor';
import { createSettingsState, type SettingsState } from '../mocks/settings';
import { createLedgerSession, isLedgerScenario, ledgerSessionReducer } from '../mocks/ledger';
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
function shellSettings(scenario: string, development: boolean) {
  const state = createSettingsState(scenario);
  if (development && scenario.startsWith('v012-companion-') && scenario !== 'v012-companion-off')
    state.values.adminPolicy = 'Ask when enabled';
  return state;
}
export function AppShell({
  surface: suppliedSurface = 'record',
  scenario: suppliedScenario = 'ready',
}: {
  surface?: Surface;
  scenario?: string;
}) {
  const t = useT(),
    text = useText(),
    environment = useEnvironment();
  const development = useDevelopmentTarget();
  const restoredScene = environment.scene;
  const restoreRevision = restoredScene?.revision;
  const initialSurface = (
    restoredScene &&
    ['record', 'edit', 'settings', 'diagnostics', 'logs', 'about'].includes(restoredScene.surface)
      ? restoredScene.surface
      : suppliedSurface
  ) as Surface;
  const scenario = restoredScene?.scenario ?? suppliedScenario;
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
  const diagnosticHeader =
    initialSurface === 'diagnostics' ? diagnosticsFixture(scenario, development) : null;
  const [companion, dispatchCompanion] = useReducer(
    diagnosticsCollectionReducer,
    { scenario, development },
    (input) => createDiagnosticsCollection(input.scenario, input.development),
  );
  useEffect(() => {
    dispatchCompanion({ type: 'reset', scenario, development });
  }, [initialSurface, scenario, restoreRevision, development]);
  useEffect(() => {
    if (!diagnosticsCollectionPending(companion)) return;
    const timer = window.setTimeout(() => dispatchCompanion({ type: 'advance' }), 600);
    return () => window.clearTimeout(timer);
  }, [companion]);
  const contentRef = useRef<HTMLDivElement>(null);
  const destinationFocus = useRef<'audio' | 'playhead' | null>(null);
  useEffect(() => {
    dispatchLedger({ type: 'reset', scenario });
  }, [initialSurface, scenario, restoreRevision]);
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
  const [settings, setSettings] = useState(() => shellSettings(scenario, development));
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const activeSettings = useRef<SettingsState | null>(null);
  useEffect(() => {
    const seed = shellSettings(scenario, development);
    settingsRef.current = seed;
    activeSettings.current = null;
    setSettings(seed);
  }, [initialSurface, scenario, restoreRevision, development]);
  useEffect(() => {
    if (development)
      dispatchCompanion({
        type: 'policy',
        policy: settings.values.adminPolicy as DiagnosticsAdminPolicy,
      });
  }, [settings.values.adminPolicy, development]);
  const [recording, reduceRecording] = useReducer(
    recorderReducer,
    initialSurface === 'record' ? scenario : 'ready',
    createRecorder,
  );
  const currentRecording = useRef(recording);
  currentRecording.current = recording;
  const headerStatus =
    diagnosticHeader && (diagnosticHeader.recording || isLedgerScenario(scenario))
      ? isLedgerScenario(scenario) && ledger.phase === 'stopped'
        ? 'ready'
        : diagnosticHeader.paused
          ? 'paused'
          : 'recording'
      : recording.status;
  const [recordingClock, setRecordingClock] = useState(false);
  const dispatchRecording = useCallback((action: RecorderAction) => {
    const before = currentRecording.current;
    const after = recorderReducer(before, action);
    const active = ['countdown', 'preparing', 'recording', 'paused', 'finalizing'];
    if (!active.includes(after.status)) activeSettings.current = null;
    else if (!activeSettings.current || !active.includes(before.status) || action.type === 'load')
      activeSettings.current = structuredClone(settingsRef.current);
    currentRecording.current = after;
    reduceRecording(action);
    if (action.type === 'load' || action.type === 'reset') setRecordingClock(false);
    if (['start', 'resume', 'countdown'].includes(action.type) && after !== before)
      setRecordingClock(true);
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
    { scenario: initialSurface === 'edit' ? scenario : 'edit-default', development },
    (input) => createEditorState(input.scenario, input.development),
  );
  useEffect(() => {
    dispatchEditor({
      type: 'LOAD',
      scenario: initialSurface === 'edit' ? scenario : 'edit-default',
      development,
    });
  }, [initialSurface, scenario, restoreRevision, development]);
  useEffect(() => {
    if (!editorState.development || !editorState.project.operation) return;
    const id = editorState.project.operation.id;
    const timer = window.setTimeout(
      () => dispatchEditor({ type: 'PROJECT_OPERATION_COMPLETE', id }),
      450,
    );
    return () => window.clearTimeout(timer);
  }, [editorState.development, editorState.project.operation?.id]);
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
  }, [initialSurface, scenario, restoreRevision]);
  useEffect(() => {
    completedRecordings.current = 0;
    dispatchNotifications({
      type: 'reset',
      scenario: scenario === 'notification-hub-many' ? 'many' : 'empty',
      open: scenario === 'notification-hub' || scenario === 'notification-hub-many',
    });
    setNotificationDetail(null);
  }, [initialSurface, scenario, restoreRevision]);
  useEffect(() => {
    if (!recordingClock || (recording.status !== 'recording' && recording.status !== 'countdown'))
      return;
    const timer = window.setInterval(
      () => dispatchRecording({ type: 'tick', milliseconds: 250 }),
      250,
    );
    return () => window.clearInterval(timer);
  }, [recording.status, recordingClock]);
  useEffect(() => {
    setSurface(initialSurface);
  }, [initialSurface, restoreRevision]);
  useEffect(() => {
    const recorderScenario =
      initialSurface === 'record' && recording.status === createRecorder(scenario).status
        ? scenario
        : recording.status === 'failed'
          ? recording.failure === 'output'
            ? 'output-unwritable'
            : recording.failure === 'audio'
              ? 'audio-unavailable'
              : 'encoder-unavailable'
          : recording.status;
    environment.setReference(
      surface,
      surface === 'record'
        ? recorderScenario
        : initialSurface === surface
          ? scenario
          : surface === 'edit'
            ? 'edit-default'
            : surface === 'about'
              ? 'default'
              : 'ready',
    );
  }, [
    surface,
    scenario,
    initialSurface,
    recording.status,
    recording.failure,
    environment.setReference,
  ]);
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
                headerStatus === 'recording' || headerStatus === 'countdown'
                  ? 'recording'
                  : headerStatus === 'paused' || headerStatus === 'recovery'
                    ? 'paused'
                    : headerStatus === 'failed'
                      ? 'error'
                      : headerStatus === 'preparing' || headerStatus === 'finalizing'
                        ? 'processing'
                        : 'idle'
              }
              animate={recordingClock}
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
          <span className="app-ready" data-status={headerStatus}>
            <i />
            {headerStatus === 'recording'
              ? t('recording')
              : headerStatus === 'paused'
                ? t('paused')
                : headerStatus === 'failed'
                  ? text('Fehler', 'Error')
                  : headerStatus === 'preparing'
                    ? text('Vorbereitung', 'Preparing')
                    : headerStatus === 'finalizing'
                      ? text('Abschluss', 'Finalizing')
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
            onClick={() => {
              if (development) dispatchCompanion({ type: 'close' });
              setClosed(true);
            }}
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
              onOpenLogs={() => setSurface('logs')}
              state={recording}
              dispatch={dispatchRecording}
              audioRouting={activeSettings.current?.audioRouting ?? settings.audioRouting}
              onAudioRoutingChange={(audioRouting) => {
                if (
                  ['countdown', 'preparing', 'recording', 'paused', 'finalizing'].includes(
                    currentRecording.current.status,
                  )
                )
                  return;
                setSettings((previous) => ({ ...previous, audioRouting }));
              }}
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
              activeState={activeSettings.current ?? undefined}
              onStateChange={setSettings}
              onOpenDiagnostics={() => setSurface('diagnostics')}
            />
          ) : surface === 'diagnostics' ? (
            <Diagnostics
              scenario={scenario}
              adminPolicy={settings.values.adminPolicy as DiagnosticsAdminPolicy}
              companionState={development ? companion : undefined}
              dispatchCompanion={development ? dispatchCompanion : undefined}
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
              <Logs scenario={initialSurface === surface ? scenario : 'default'} />
            </div>
          ) : (
            <About scenario={scenario} />
          )}
        </div>
      )}
    </Editable>
  );
}
