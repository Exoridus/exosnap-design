import { useEffect, useState } from 'react';
import { Brand, Button, IconButton, Notice, Tabs } from '../components';
import { Editable } from '../inspector/Editable';
import { useT, useText } from '../locales';
import { useEnvironment } from '../workflows/environment';
import { Recorder } from './Recorder';
import { Editor } from './Editor';
import { Settings } from './Settings';
import { About, Diagnostics, Logs } from './Auxiliary';
import './shell.css';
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
  useEffect(() => {
    setSurface(initialSurface);
  }, [initialSurface]);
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
          <Brand />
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
          <IconButton icon="speaker" label={t('systemAudio')} size="compact" quiet selected />
          <IconButton icon="mic" label={t('microphone')} size="compact" quiet />
          <IconButton icon="webcam" label={t('webcam')} size="compact" quiet />
          <span className="app-ready">
            <i />
            {t('ready')}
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
            />
          ) : surface === 'edit' ? (
            <Editor scenario={initialSurface === surface ? scenario : 'edit-default'} />
          ) : surface === 'settings' ? (
            <Settings scenario={scenario} onGlobalsChange={environment.setGlobals} />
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
