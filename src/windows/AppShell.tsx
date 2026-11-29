import { useEffect, useReducer, useState } from 'react';
import { Brand, Button, IconButton, Notice, Tabs } from '../components';
import { Editable } from '../inspector/Editable';
import { useT, useText } from '../locales';
import { useEnvironment } from '../workflows/environment';
import { Recorder } from './Recorder';
import { Editor } from './Editor';
import { Settings } from './Settings';
import { About, Diagnostics, Logs } from './Auxiliary';
import './shell.css';
import { createRecorder, recorderReducer } from '../mocks/recorder';
import { createEditorState, editorReducer } from '../mocks/editor';
import { createSettingsState } from '../mocks/settings';
export type Surface = 'record' | 'edit' | 'settings' | 'diagnostics' | 'logs' | 'about';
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
  const [notification, setNotification] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [settings, setSettings] = useState(() => createSettingsState(scenario));
  useEffect(() => {
    setSettings(createSettingsState(scenario));
  }, [initialSurface, scenario]);
  const [recording, dispatchRecording] = useReducer(
    recorderReducer,
    initialSurface === 'record' ? scenario : 'ready',
    createRecorder,
  );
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
        <Editable id="app.brand" name="ExoBrandWordmark" className="app-brand">
          <Brand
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
          <IconButton
            icon="speaker"
            label={t('systemAudio')}
            size="compact"
            quiet
            selected={recording.systemAudio}
            onClick={() => dispatchRecording({ type: 'toggle', device: 'systemAudio' })}
          />
          <IconButton
            icon="mic"
            label={t('microphone')}
            size="compact"
            quiet
            selected={recording.microphone}
            onClick={() => dispatchRecording({ type: 'toggle', device: 'microphone' })}
          />
          <IconButton
            icon="webcam"
            label={t('webcam')}
            size="compact"
            quiet
            selected={recording.webcam}
            onClick={() => dispatchRecording({ type: 'toggle', device: 'webcam' })}
          />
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
        <IconButton
          icon="flag"
          label={t('notifications')}
          size="compact"
          quiet
          onClick={() => setNotification(!notification)}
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
      {notification && (
        <div className="app-notification">
          <Notice
            title={text('Keine neuen Benachrichtigungen', 'No new notifications')}
            tone="neutral"
            onClose={() => setNotification(false)}
          >
            {text('Deine letzte Aufnahme ist bereit.', 'Your last recording is ready.')}
          </Notice>
        </div>
      )}
      {minimized ? (
        <div className="window-closed">
          <Brand />
          <Button onClick={() => setMinimized(false)}>
            {text('Fenster wiederherstellen', 'Restore window')}
          </Button>
        </div>
      ) : (
        <div className="app-content" key={`${surface}:${scenario}`}>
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
            <Diagnostics scenario={scenario} />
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
