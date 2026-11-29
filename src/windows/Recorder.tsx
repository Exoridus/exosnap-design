import { useEffect, useReducer, useState, type Dispatch } from 'react';
import {
  AudioMeter,
  Badge,
  Button,
  Card,
  Dialog,
  Icon,
  IconButton,
  Menu,
  Notice,
  SegmentedControl,
  Select,
  SettingRow,
  Slider,
  Switch,
  TestCard,
  TextField,
} from '../components';
import { Editable } from '../inspector/Editable';
import {
  createRecorder,
  formatDuration,
  recorderReducer,
  type RecorderState,
  type RecorderAction,
} from '../mocks/recorder';
import { useT, useText } from '../locales';
import { useEnvironment } from '../workflows/environment';
import './recorder.css';

export function Recorder({
  scenario = 'ready',
  onEdit,
  state: controlledState,
  dispatch: controlledDispatch,
}: {
  scenario?: string;
  onEdit?: () => void;
  state?: RecorderState;
  dispatch?: Dispatch<RecorderAction>;
}) {
  const [internalState, internalDispatch] = useReducer(recorderReducer, scenario, createRecorder);
  const state = controlledState ?? internalState;
  const dispatch = controlledDispatch ?? internalDispatch;
  const { setReference } = useEnvironment();
  useEffect(() => setReference('record', state.status), [setReference, state.status]);
  const [picker, setPicker] = useState(false);
  const [sourceType, setSourceType] = useState('display');
  const [chosen, setChosen] = useState('Display 1');
  const [deviceDialog, setDeviceDialog] = useState<'audio' | 'webcam' | null>(null);
  const [volume, setVolume] = useState(80);
  const [device, setDevice] = useState('Default');
  const [resolution, setResolution] = useState('1920×1080');
  const [notice, setNotice] = useState('');
  const text = useText(),
    t = useT();
  useEffect(() => {
    if (controlledState) return;
    if (state.status !== 'recording' && state.status !== 'countdown') return;
    const timer = window.setInterval(() => dispatch({ type: 'tick', milliseconds: 250 }), 250);
    return () => clearInterval(timer);
  }, [state.status, controlledState, dispatch]);
  const locked = state.status === 'recording' || state.status === 'paused';
  const status =
    state.status === 'recording'
      ? t('recording')
      : state.status === 'paused'
        ? t('paused')
        : state.status === 'completed'
          ? t('completed')
          : t('ready');
  return (
    <Editable
      id="recorder.root"
      name="RecordPage"
      source="app/quick/ExoSnap/Quick/RecordPage.qml"
      layout="flex"
      container
      className="recorder-root"
    >
      <Editable
        id="recorder.preview"
        name="RecordPreviewStage"
        source="app/quick/ExoSnap/Quick/RecordPage.qml"
        className="record-preview"
      >
        {state.source ? (
          <div className="record-media">
            <TestCard />
          </div>
        ) : (
          <div className="record-empty">
            <Icon name="display" size={48} />
            <h2>{t('noSource')}</h2>
            <p>
              {text(
                'Wähle einen Bildschirm, ein Fenster oder einen Bereich.',
                'Choose a display, window, or region to record.',
              )}
            </p>
            <Button tone="primary" icon="plus" onClick={() => setPicker(true)}>
              {t('sourceSelection')}
            </Button>
          </div>
        )}
        <div className="record-preview-chrome">
          <Badge>1920×1080 · AV1 · 60 CFR</Badge>
          <div className="exo-row">
            <Button size="compact" icon="display" disabled={locked} onClick={() => setPicker(true)}>
              {t('display')}: {state.source || '—'}
            </Button>
            <IconButton
              icon="plus"
              label={t('sourceSelection')}
              size="compact"
              onClick={() => setPicker(true)}
              disabled={locked}
            />
          </div>
        </div>
        {state.webcam && (
          <Editable id="recorder.webcam" name="WebcamOverlay" className="record-webcam">
            <div>
              <Icon name="webcam" size={28} />
              <span>{text('Webcam-Vorschau', 'Webcam preview')}</span>
            </div>
          </Editable>
        )}
        {state.status === 'countdown' && (
          <div className="record-countdown" role="status">
            <strong>{Math.ceil(state.countdown)}</strong>
            <Button onClick={() => dispatch({ type: 'reset' })}>{t('cancel')}</Button>
          </div>
        )}
        {state.status === 'paused' && (
          <div className="record-paused">
            <Icon name="pause" size={20} />
            {t('paused')}
          </div>
        )}
        {state.status === 'completed' && (
          <div className="record-review">
            <Card
              title={t('completed')}
              subtitle={`${formatDuration(state.elapsed)} · 1920 × 1080 · 60 fps`}
            >
              <div className="exo-row">
                <Button onClick={() => dispatch({ type: 'reset' })}>{t('newRecording')}</Button>
                <Button tone="primary" onClick={onEdit} icon="scissors">
                  {t('openInEditor')}
                </Button>
              </div>
            </Card>
          </div>
        )}
        {(state.status === 'failed' || state.status === 'recovery') && (
          <div className="record-review">
            <Card
              title={
                state.status === 'recovery'
                  ? t('recovery')
                  : state.failure === 'audio'
                    ? t('deviceUnavailable')
                    : state.failure === 'output'
                      ? text('Zielordner nicht beschreibbar', 'Output folder is not writable')
                      : t('encoderUnavailable')
              }
            >
              <p className="exo-muted">
                {state.status === 'recovery'
                  ? text(
                      'Eine unvollständige Aufnahme kann wiederhergestellt werden.',
                      'An interrupted recording can be recovered.',
                    )
                  : text(
                      'Prüfe deine Konfiguration und versuche es erneut.',
                      'Check the configuration and try again.',
                    )}
              </p>
              <div className="exo-row" style={{ marginTop: 20 }}>
                <Button onClick={() => dispatch({ type: 'reset' })}>{t('cancel')}</Button>
                <Button tone="primary" onClick={() => dispatch({ type: 'recover' })}>
                  {text('Wiederherstellen', 'Recover')}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </Editable>
      {state.failure === 'audio' && state.status === 'recording' && (
        <Notice title={t('deviceUnavailable')} tone="warning">
          {text(
            'Die Videoaufnahme läuft weiter. Eine Audiospur fehlt.',
            'Video recording continues. One audio source is unavailable.',
          )}
        </Notice>
      )}
      <Editable
        id="recorder.transport"
        name="RecordTransportDock"
        source="app/quick/ExoSnap/Quick/RecordTransportDock.qml"
        layout="flex"
        container
        className="record-transport"
      >
        <Editable
          id="recorder.sources"
          name="RecordSourceToggles"
          layout="flex"
          container
          className="record-source-toggles"
        >
          <IconButton
            icon="speaker"
            label={t('systemAudio')}
            selected={state.systemAudio}
            pill
            size="large"
            onClick={() => dispatch({ type: 'toggle', device: 'systemAudio' })}
            onContextMenu={(e) => {
              e.preventDefault();
              setDeviceDialog('audio');
            }}
          />
          <IconButton
            icon="mic"
            label={t('microphone')}
            selected={state.microphone}
            pill
            size="large"
            onClick={() => dispatch({ type: 'toggle', device: 'microphone' })}
            onContextMenu={(e) => {
              e.preventDefault();
              setDeviceDialog('audio');
            }}
          />
          <IconButton
            icon="webcam"
            label={t('webcam')}
            selected={state.webcam}
            pill
            size="large"
            onClick={() => dispatch({ type: 'toggle', device: 'webcam' })}
            onContextMenu={(e) => {
              e.preventDefault();
              setDeviceDialog('webcam');
            }}
          />
          {locked && (
            <div className="record-live-meter">
              <AudioMeter
                value={
                  state.status === 'paused' ? 0 : 40 + Math.abs(Math.sin(state.elapsed / 280)) * 44
                }
              />
            </div>
          )}
        </Editable>
        <Editable id="recorder.timer" name="RecordingTime" editableText className="record-timer">
          <span className="exo-mono" role="timer" aria-label={t('duration')}>
            {formatDuration(state.elapsed)}
          </span>
          {locked && <small>{status}</small>}
        </Editable>
        <Editable
          id="recorder.actions"
          name="RecordActions"
          layout="flex"
          container
          className="record-action-group"
        >
          <IconButton
            icon="shutter"
            label={text('Screenshot erstellen', 'Take screenshot')}
            size="large"
            pill
            onClick={() =>
              setNotice(
                text('Screenshot im Entwurf erstellt', 'Screenshot added to the simulated session'),
              )
            }
          />
          {locked ? (
            <>
              <Button
                icon={state.status === 'paused' ? 'run' : 'pause'}
                size="large"
                onClick={() => dispatch({ type: state.status === 'paused' ? 'resume' : 'pause' })}
              >
                {state.status === 'paused' ? t('resume') : t('pause')}
              </Button>
              <Button
                icon="stop"
                tone="primary"
                size="large"
                onClick={() => dispatch({ type: 'stop' })}
              >
                {t('stop')}
              </Button>
            </>
          ) : (
            <div className="record-start-split">
              <Editable
                id="recorder.record-button"
                name="RecordButton"
                component="Button"
                source="app/quick/ExoSnap/Quick/ExoButton.qml"
                editableText
                as="span"
                style={{ display: 'inline-flex' }}
              >
                <Button
                  tone="primary"
                  size="large"
                  disabled={state.status !== 'ready'}
                  onClick={() => dispatch({ type: 'start' })}
                >
                  {t('start')}
                </Button>
              </Editable>
              <Menu
                label={text('Aufnahmeoptionen', 'Recording options')}
                items={[
                  {
                    label: text('Mit Countdown starten', 'Start with countdown'),
                    icon: 'clock',
                    onClick: () => dispatch({ type: 'countdown' }),
                    disabled: state.status !== 'ready',
                  },
                  {
                    label: text('Audiogeräte', 'Audio devices'),
                    icon: 'mixer',
                    onClick: () => setDeviceDialog('audio'),
                  },
                  {
                    label: text('Webcam konfigurieren', 'Configure webcam'),
                    icon: 'webcam',
                    onClick: () => setDeviceDialog('webcam'),
                  },
                ]}
              />
            </div>
          )}
        </Editable>
      </Editable>
      {notice && (
        <div className="record-toast">
          <Notice title={notice} tone="success" onClose={() => setNotice('')} />
        </div>
      )}
      <Dialog
        open={picker}
        title={t('sourceSelection')}
        onClose={() => setPicker(false)}
        footer={
          <>
            <Button onClick={() => setPicker(false)}>{t('cancel')}</Button>
            <Button
              tone="primary"
              onClick={() => {
                dispatch({ type: 'source', source: chosen });
                setPicker(false);
              }}
            >
              {t('apply')}
            </Button>
          </>
        }
      >
        <SegmentedControl
          label={t('sources')}
          value={sourceType}
          onChange={(v) => {
            setSourceType(v);
            setChosen(
              v === 'display' ? 'Display 1' : v === 'window' ? 'ExoSnap Design' : 'Region 1280×720',
            );
          }}
          options={[
            { value: 'display', label: t('display'), icon: 'display' },
            { value: 'window', label: t('window'), icon: 'app-window' },
            { value: 'region', label: t('region'), icon: 'region' },
          ]}
        />
        <div className="source-picker-grid">
          {(sourceType === 'display'
            ? ['Display 1', 'Display 2']
            : sourceType === 'window'
              ? ['ExoSnap Design', 'Browser', 'Terminal']
              : ['Region 1280×720', 'Region 1920×1080']
          ).map((name) => (
            <button
              key={name}
              className="source-choice"
              aria-pressed={chosen === name}
              onClick={() => setChosen(name)}
            >
              <div className="source-thumb">
                <TestCard />
              </div>
              <span>
                <Icon
                  name={
                    sourceType === 'window'
                      ? 'app-window'
                      : sourceType === 'region'
                        ? 'region'
                        : 'display'
                  }
                  size={16}
                />
                {name}
                {chosen === name && <Icon name="check" size={16} />}
              </span>
            </button>
          ))}
        </div>
      </Dialog>
      <Dialog
        open={!!deviceDialog}
        title={deviceDialog === 'webcam' ? t('webcam') : text('Audio-Routing', 'Audio routing')}
        onClose={() => setDeviceDialog(null)}
        footer={
          <Button tone="primary" onClick={() => setDeviceDialog(null)}>
            {t('apply')}
          </Button>
        }
      >
        <div className="exo-stack">
          <SettingRow label={text('Gerät', 'Device')}>
            <Select
              label={text('Gerät', 'Device')}
              value={device}
              options={['Default', 'USB Audio', 'Virtual Device']}
              onChange={setDevice}
            />
          </SettingRow>
          {deviceDialog === 'webcam' ? (
            <>
              <SettingRow label={text('Webcam aktiv', 'Webcam enabled')}>
                <Switch
                  label={t('webcam')}
                  checked={state.webcam}
                  onChange={() => dispatch({ type: 'toggle', device: 'webcam' })}
                />
              </SettingRow>
              <Select
                label={text('Auflösung', 'Resolution')}
                value={resolution}
                options={['1920×1080', '1280×720']}
                onChange={setResolution}
              />
            </>
          ) : (
            <>
              <Slider label={t('volume')} value={volume} onChange={setVolume} />
              <AudioMeter value={volume * 0.7} label={text('Testsignal', 'Test signal')} />
              <TextField
                label={text('Spurname', 'Track name')}
                value={device}
                onChange={setDevice}
              />
            </>
          )}
        </div>
      </Dialog>
    </Editable>
  );
}
