import {
  cloneElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch,
} from 'react';
import { Button, Dialog, Icon, Notice, Select, SettingRow, Switch, TestCard } from '../components';
import { AudioRoutingPanel } from '../components/AudioRouting';
import { createAudioRoutingState, type AudioRoutingState } from '../mocks/audioRouting';
import { RecordingReview } from '../components/RecordingReview';
import { RecordSplitButton } from '../components/RecordSplitButton';
import { RecordSourceToggle } from '../components/RecordSourceToggle';
import { RecordActionButton } from '../components/RecordActionButton';
import { RecordSceneOverlay, type SceneRect } from '../components/RecordSceneOverlay';
import {
  SceneItemContextMenu,
  sameSceneItemTarget,
  type SceneItemMenuTarget,
} from '../components/SceneItemContextMenu';
import { GamepadOverlayControls } from '../components/GamepadOverlayControls';
import {
  createGamepadOverlayState,
  gamepadOverlayReducer,
  gamepadTarget,
  gamepadMenuTarget,
  gamepadDeviceMenuEntries,
} from '../mocks/gamepadOverlay';
import { NativePopup } from '../components/NativePopup';
import { RecordPreviewChrome } from '../components/RecordPreviewChrome';
import { PreviewMetricsOverlay } from '../components/PreviewMetricsOverlay';
import { RecordSourcePicker } from '../components/RecordSourcePicker';
import { sourcePickerScenarios } from '../mocks/sourcePicker';
import { RegionSelection } from './RegionSelection';
import { RecoveryOverlay } from './auxiliary/RecoveryOverlay';
import {
  CrashReportOverlay,
  RecordingErrorOverlay,
  WhatsNewOverlay,
} from './auxiliary/ReportOverlays';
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
  onOpenLogs,
  state: controlledState,
  dispatch: controlledDispatch,
  audioRouting: controlledAudioRouting,
  onAudioRoutingChange,
}: {
  scenario?: string;
  onEdit?: () => void;
  onOpenLogs?: () => void;
  state?: RecorderState;
  dispatch?: Dispatch<RecorderAction>;
  audioRouting?: AudioRoutingState;
  onAudioRoutingChange?: (state: AudioRoutingState) => void;
}) {
  const [internalState, internalDispatch] = useReducer(recorderReducer, scenario, createRecorder);
  const state = controlledState ?? internalState;
  const [clockRunning, setClockRunning] = useState(false);
  const dispatch = useCallback(
    (action: RecorderAction) => {
      if (action.type === 'load' || action.type === 'reset') setClockRunning(false);
      else if (['start', 'resume', 'countdown'].includes(action.type)) setClockRunning(true);
      (controlledDispatch ?? internalDispatch)(action);
    },
    [controlledDispatch],
  );
  const { setReference } = useEnvironment();
  useEffect(() => setReference('record', state.status), [setReference, state.status]);
  const [picker, setPicker] = useState(() =>
    (sourcePickerScenarios as readonly string[]).includes(scenario),
  );
  const [regionAspect, setRegionAspect] = useState<number | null | undefined>(undefined);
  const [deviceDialog, setDeviceDialog] = useState<'audio' | 'webcam' | null>(null);
  const [internalAudioRouting, setInternalAudioRouting] = useState(() => createAudioRoutingState());
  const audioRouting = controlledAudioRouting ?? internalAudioRouting;
  const [device, setDevice] = useState('Default');
  const [resolution, setResolution] = useState('1920×1080');
  const [notice, setNotice] = useState('');
  const [scenarioOverlay, setScenarioOverlay] = useState(true);
  const timerRef = useRef<HTMLSpanElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [dockWidth, setDockWidth] = useState(1200);
  useLayoutEffect(() => {
    const dock = timerRef.current?.closest<HTMLElement>('.record-transport');
    if (!dock || typeof ResizeObserver === 'undefined') return;
    const observe = new ResizeObserver(() => setDockWidth(dock.offsetWidth));
    observe.observe(dock);
    setDockWidth(dock.offsetWidth || 1200);
    return () => observe.disconnect();
  }, []);
  const compact = dockWidth < 1000;
  const [more, setMore] = useState<HTMLElement | null>(null);
  const [gamepad, setGamepad] = useState(() => createGamepadOverlayState('disabled', true));
  const [gamepadOptions, setGamepadOptions] = useState(false);
  const [gamepadAnchor, setGamepadAnchor] = useState<HTMLElement | null>(null);
  const [webcamRect, setWebcamRect] = useState<SceneRect>({
    x: 0,
    y: 0,
    width: 0.25,
    height: 0.25,
  });
  const [gamepadRect, setGamepadRect] = useState<SceneRect>({
    x: 0.7,
    y: 0.65,
    width: 0.25,
    height: 0.3,
  });
  const [webcamVisible, setWebcamVisible] = useState(true);
  const [webcamRevision, setWebcamRevision] = useState(1);
  const [selectedOverlay, setSelectedOverlay] = useState<'webcam' | 'gamepad' | null>(null);
  const [frontOverlay, setFrontOverlay] = useState<'webcam' | 'gamepad'>('gamepad');
  const [sceneMenu, setSceneMenu] = useState<{
    item: 'webcam' | 'gamepad';
    target: SceneItemMenuTarget;
    point: { x: number; y: number };
    anchor: HTMLElement;
  } | null>(null);
  const [showMetrics, setShowMetrics] = useState(false);
  const text = useText(),
    t = useT();
  useEffect(() => {
    if (controlledState || !clockRunning) return;
    if (state.status !== 'recording' && state.status !== 'countdown') return;
    const timer = window.setInterval(() => dispatch({ type: 'tick', milliseconds: 250 }), 250);
    return () => clearInterval(timer);
  }, [state.status, controlledState, clockRunning, dispatch]);
  const locked = state.status === 'recording' || state.status === 'paused';
  const sourceLocked = locked || ['countdown', 'preparing', 'finalizing'].includes(state.status);
  const sceneEditable = !['preparing', 'finalizing', 'failed'].includes(state.status);
  const webcamTarget: SceneItemMenuTarget = {
    sourceId: 'fixture-webcam',
    itemId: 'fixture-webcam-item',
    runtime: '1',
    editRevision: `webcam:${webcamRevision}`,
    editable: sceneEditable,
    outputVisible: webcamVisible,
    canBringToFront: gamepad.enabled && frontOverlay !== 'webcam',
    canSendToBack: gamepad.enabled && frontOverlay === 'webcam',
  };
  const controllerTarget = {
    ...gamepadMenuTarget(gamepad),
    editable: sceneEditable,
    canBringToFront: state.webcam && frontOverlay !== 'gamepad',
    canSendToBack: state.webcam && frontOverlay === 'gamepad',
  };
  const openSceneMenu = (
    item: 'webcam' | 'gamepad',
    point: { x: number; y: number },
    anchor: HTMLElement,
  ) => {
    setSelectedOverlay(item);
    setSceneMenu({
      item,
      point,
      anchor,
      target: item === 'webcam' ? webcamTarget : controllerTarget,
    });
  };
  const removeOverlay = (item: 'webcam' | 'gamepad') => {
    if (item === 'webcam') {
      if (state.webcam) dispatch({ type: 'toggle', device: 'webcam' });
      setWebcamRevision((value) => value + 1);
    } else
      setGamepad((value) =>
        gamepadOverlayReducer(value, {
          type: 'enabled',
          target: gamepadTarget(value),
          value: false,
        }),
      );
    setSelectedOverlay(null);
  };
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
        {state.source && state.status !== 'completed' ? (
          <div ref={frameRef} className="record-media">
            <TestCard />
            {state.webcam && (
              <RecordSceneOverlay
                label={text('Webcam-Overlay', 'Webcam overlay')}
                rect={webcamRect}
                editable={sceneEditable}
                selected={selectedOverlay === 'webcam'}
                outputVisible={webcamVisible}
                style={{ zIndex: frontOverlay === 'webcam' ? 3 : 2 }}
                onSelect={() => setSelectedOverlay('webcam')}
                onRectChange={(rect) => {
                  setWebcamRect(rect);
                  setWebcamRevision((value) => value + 1);
                }}
                onRemove={() => removeOverlay('webcam')}
                onContextMenu={(point, anchor) => openSceneMenu('webcam', point, anchor)}
              >
                <Editable
                  id="recorder.webcam"
                  name="WebcamOverlay"
                  source="app/quick/ExoSnap/Quick/RecordWebcamOverlay.qml"
                  className="record-webcam-fixture"
                >
                  <Icon name="webcam" size={28} />
                  <span>{text('Webcam-Vorschau', 'Webcam preview')}</span>
                </Editable>
              </RecordSceneOverlay>
            )}
            {gamepad.enabled && (
              <RecordSceneOverlay
                label={text('Gamepad-Overlay', 'Gamepad overlay')}
                rect={gamepadRect}
                editable={sceneEditable}
                selected={selectedOverlay === 'gamepad'}
                outputVisible={gamepad.outputVisible}
                style={{ zIndex: frontOverlay === 'gamepad' ? 3 : 2 }}
                onSelect={() => setSelectedOverlay('gamepad')}
                onRectChange={(rect) => {
                  setGamepadRect(rect);
                  setGamepad((value) => ({
                    ...value,
                    editRevision: `${value.editRevision}:placement`,
                  }));
                }}
                onRemove={() => removeOverlay('gamepad')}
                onContextMenu={(point, anchor) => openSceneMenu('gamepad', point, anchor)}
              >
                <div className="record-gamepad-fixture" style={{ opacity: gamepad.opacity }}>
                  <Icon name="gamepad" size={120} />
                </div>
              </RecordSceneOverlay>
            )}
            {scenario === 'benchmark-metrics' && (
              <PreviewMetricsOverlay
                frameReady
                presentationRate={59.94}
                sourceDeliveryRate={60}
                frameTimeP95Ms={1.8}
                frameTimeP99Ms={2.7}
                expanded={showMetrics}
                onToggle={setShowMetrics}
                style={{ position: 'absolute', top: 48, left: 12 }}
              />
            )}
          </div>
        ) : !state.source ? (
          <div className="record-empty">
            <h2>{text('Aufnahmequelle wählen', 'Choose recording source')}</h2>
            <p>
              {text(
                'Wähle einen Bildschirm, ein Fenster oder einen Bereich, um fortzufahren.',
                'Choose a display, window, or region to continue.',
              )}
            </p>
            <Button tone="primary" icon="layers" onClick={() => setPicker(true)}>
              {text('Quelle wählen', 'Choose source')}
            </Button>
          </div>
        ) : null}
        {state.status !== 'completed' && (
          <RecordPreviewChrome
            formatText={state.source ? '1920×1080 · AV1 · 60 CFR' : 'AV1 · 60 CFR'}
            sourceText={
              state.source
                ? `${t(state.sourceKind === 'window' ? 'window' : state.sourceKind === 'region' ? 'region' : 'display')}: ${state.source}`
                : t('sourceSelection')
            }
            sourceGlyph={
              state.sourceKind === 'window'
                ? 'app-window'
                : state.sourceKind === 'region'
                  ? 'region'
                  : 'display'
            }
            sourceEnabled={!sourceLocked}
            overlayEnabled={sceneEditable}
            webcamEnabled={state.webcam}
            controllerEnabled={gamepad.enabled}
            controllerAvailable
            controllerEditable={sceneEditable}
            metricsVisible={locked}
            dropsText="0 drops"
            driftText="+0.5 ms"
            sizeText="24 MiB"
            onSourceRequested={() => setPicker(true)}
            onWebcamRequested={() => {
              if (state.webcam) setDeviceDialog('webcam');
              else {
                dispatch({ type: 'toggle', device: 'webcam' });
                setWebcamVisible(true);
                setSelectedOverlay('webcam');
              }
            }}
            onControllerRequested={(anchor) => {
              setGamepadAnchor(anchor);
              if (gamepad.enabled) setGamepadOptions(true);
              else {
                setGamepad((value) => ({
                  ...gamepadOverlayReducer(value, {
                    type: 'enabled',
                    target: gamepadTarget(value),
                    value: true,
                  }),
                  outputVisible: true,
                }));
                setSelectedOverlay('gamepad');
              }
            }}
          />
        )}
        {state.status === 'completed' && (
          <RecordingReview
            durationMs={
              ['completed', 'record-completed'].includes(scenario) ? 754000 : state.elapsed
            }
            initialPositionMs={['completed', 'record-completed'].includes(scenario) ? 12000 : 0}
            onClose={() => dispatch({ type: 'reset' })}
          />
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
        className={`record-transport${compact ? ' is-compact' : ''}`}
      >
        <Editable
          id="recorder.sources"
          name="RecordSourceToggles"
          layout="flex"
          container
          className="record-source-toggles"
        >
          <RecordSourceToggle
            glyph="speaker"
            shortLabel="SYS"
            accessibleLabel={t('systemAudio')}
            checkedState={state.systemAudio}
            available={!['countdown', 'preparing', 'finalizing', 'failed'].includes(state.status)}
            unavailableReason={
              ['countdown', 'preparing', 'finalizing', 'failed'].includes(state.status)
                ? text(
                    'Audioquellen können in diesem Aufnahmezustand nicht geändert werden.',
                    'Audio sources cannot be changed in this recording state.',
                  )
                : ''
            }
            compact={compact}
            meterLevel={locked && state.status !== 'paused' && state.systemAudio ? 0.44 : 0}
            onClick={() => dispatch({ type: 'toggle', device: 'systemAudio' })}
            onContextMenu={(e) => {
              e.preventDefault();
              setDeviceDialog('audio');
            }}
          />
          <RecordSourceToggle
            glyph="mic"
            shortLabel="MIC"
            accessibleLabel={t('microphone')}
            checkedState={state.microphone}
            available={!['countdown', 'preparing', 'finalizing', 'failed'].includes(state.status)}
            unavailableReason={
              ['countdown', 'preparing', 'finalizing', 'failed'].includes(state.status)
                ? text(
                    'Audioquellen können in diesem Aufnahmezustand nicht geändert werden.',
                    'Audio sources cannot be changed in this recording state.',
                  )
                : ''
            }
            compact={compact}
            errorState={state.failure === 'audio'}
            meterLevel={
              locked && state.status !== 'paused' && state.microphone && state.failure !== 'audio'
                ? 0.28
                : 0
            }
            onClick={() => dispatch({ type: 'toggle', device: 'microphone' })}
            onContextMenu={(e) => {
              e.preventDefault();
              setDeviceDialog('audio');
            }}
          />
          <RecordSourceToggle
            glyph="webcam"
            shortLabel="CAM"
            accessibleLabel={t('webcam')}
            checkedState={state.webcam}
            compact={compact}
            available={sceneEditable}
            unavailableReason={
              sceneEditable
                ? ''
                : text(
                    'Die Kamera kann in diesem Aufnahmezustand nicht geändert werden.',
                    'The camera cannot be changed in this recording state.',
                  )
            }
            onClick={() => dispatch({ type: 'toggle', device: 'webcam' })}
            onContextMenu={(e) => {
              e.preventDefault();
              setDeviceDialog('webcam');
            }}
          />
        </Editable>
        <Editable id="recorder.timer" name="RecordingTime" editableText className="record-timer">
          <span
            ref={timerRef}
            className="exo-mono"
            role="timer"
            aria-label={t('duration')}
            data-phase={state.status}
          >
            {state.status === 'countdown'
              ? Math.ceil(state.countdown)
              : formatDuration(state.status === 'completed' ? 0 : state.elapsed)}
          </span>
        </Editable>
        <Editable
          id="recorder.actions"
          name="RecordActions"
          layout="flex"
          container
          className="record-action-group"
        >
          {dockWidth >= 1100 && !['preparing', 'finalizing', 'failed'].includes(state.status) && (
            <RecordActionButton
              glyph="shutter"
              accessibleLabel={text('Screenshot erstellen', 'Take screenshot')}
              compact={compact}
              available={!!state.source && state.status !== 'completed'}
              unavailableReason={text(
                'Die Vorschau hat noch kein Bild bereitgestellt.',
                'The preview has not produced a frame yet.',
              )}
              onClick={() =>
                setNotice(
                  text(
                    'Screenshot im Entwurf erstellt',
                    'Screenshot added to the simulated session',
                  ),
                )
              }
            />
          )}
          {(dockWidth < 1100 || (locked && dockWidth < 1600)) && state.status !== 'failed' && (
            <span className="record-more-action">
              <RecordActionButton
                glyph="overflow"
                accessibleLabel={text('Weitere Aufnahmeaktionen', 'More recording actions')}
                compact={compact}
                onClick={() =>
                  setMore(
                    timerRef.current
                      ?.closest('.record-transport')
                      ?.querySelector<HTMLElement>('.record-more-action button') ?? null,
                  )
                }
              />
            </span>
          )}
          {dockWidth >= 1600 && locked && (
            <>
              <RecordActionButton
                glyph="flag"
                accessibleLabel={text('Marker hinzufügen', 'Add marker')}
                compact={compact}
                onClick={() =>
                  setNotice(
                    text(
                      'Marker zum Aufnahmebeispiel hinzugefügt',
                      'Marker added to the simulated recording',
                    ),
                  )
                }
              />
              <RecordActionButton
                glyph="split-track"
                accessibleLabel={text('Aufnahme teilen', 'Split recording')}
                compact={compact}
                onClick={() =>
                  setNotice(
                    text(
                      'Neues Aufnahmesegment im Beispiel begonnen',
                      'New simulated recording segment started',
                    ),
                  )
                }
              />
            </>
          )}
          {locked ? (
            <>
              {(state.status === 'paused' || dockWidth >= 1100) && (
                <RecordActionButton
                  glyph={state.status === 'paused' ? undefined : 'pause'}
                  text={state.status === 'paused' ? t('resume') : t('pause')}
                  accessibleLabel={state.status === 'paused' ? t('resume') : t('pause')}
                  round={state.status !== 'paused'}
                  emphasised={state.status === 'paused'}
                  compact={compact}
                  onClick={() => dispatch({ type: state.status === 'paused' ? 'resume' : 'pause' })}
                />
              )}
              <RecordActionButton
                accessibleLabel={t('stop')}
                text={t('stop')}
                round={false}
                emphasised
                compact={compact}
                emphasisColor="var(--exo-error)"
                emphasisTextColor="var(--exo-error-ink)"
                emphasisOutlined={state.status === 'paused'}
                onClick={() => dispatch({ type: 'stop' })}
              />
            </>
          ) : state.status === 'failed' ? (
            <RecordActionButton
              glyph="back"
              accessibleLabel={text('Zurück zum Aufnahmebereich', 'Back to the transport')}
              compact={compact}
              onClick={() => dispatch({ type: 'recover' })}
            />
          ) : (
            <div className="record-start-split">
              <RecordSplitButton
                compact={compact}
                canStart={['ready', 'completed'].includes(state.status) && !!state.source}
                countdownActive={state.status === 'countdown'}
                preparing={state.status === 'preparing'}
                finalizing={state.status === 'finalizing'}
                savingProgress={state.savingProgress}
                accessibleLabel={
                  state.status === 'countdown'
                    ? text('Countdown abbrechen', 'Cancel countdown')
                    : ['ready', 'completed', 'no-source', 'failed'].includes(state.status)
                      ? t('start')
                      : undefined
                }
                onStart={(seconds) =>
                  dispatch(seconds === 0 ? { type: 'start' } : { type: 'countdown', seconds })
                }
                onCancelCountdown={() => dispatch({ type: 'reset' })}
                renderMain={(button) => (
                  <Editable
                    id="recorder.record-button"
                    name="RecordButton"
                    component="Button"
                    source="app/quick/ExoSnap/Quick/RecordSplitButton.qml"
                    editableText
                    as="span"
                    style={{ display: 'inline-flex' }}
                  >
                    {cloneElement(button, {
                      'aria-label': ['ready', 'completed', 'no-source', 'failed'].includes(
                        state.status,
                      )
                        ? undefined
                        : button.props['aria-label'],
                    })}
                  </Editable>
                )}
              />
            </div>
          )}
          {state.status === 'completed' && (
            <Button onClick={onEdit} aria-label={t('openInEditor')}>
              {t('edit')}
            </Button>
          )}
        </Editable>
      </Editable>
      <NativePopup
        open={!!more}
        label={text('Weitere Aufnahmeaktionen', 'More recording actions')}
        anchor={more}
        placement="above-end"
        returnFocus={more}
        onClose={() => setMore(null)}
      >
        {locked && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              dispatch({ type: state.status === 'paused' ? 'resume' : 'pause' });
              setMore(null);
            }}
          >
            {state.status === 'paused' ? t('resume') : t('pause')}
          </button>
        )}
        <button
          type="button"
          role="menuitem"
          disabled={
            !state.source || ['preparing', 'finalizing', 'completed'].includes(state.status)
          }
          onClick={() => {
            setNotice(
              text('Screenshot im Entwurf erstellt', 'Screenshot added to the simulated session'),
            );
            setMore(null);
          }}
        >
          {text('Screenshot erstellen', 'Capture frame')}
        </button>
        {locked && (
          <>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setNotice(
                  text(
                    'Marker zum Aufnahmebeispiel hinzugefügt',
                    'Marker added to the simulated recording',
                  ),
                );
                setMore(null);
              }}
            >
              {text('Marker hinzufügen', 'Add marker')}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setNotice(
                  text(
                    'Neues Aufnahmesegment im Beispiel begonnen',
                    'New simulated recording segment started',
                  ),
                );
                setMore(null);
              }}
            >
              {text('Aufnahme teilen', 'Split recording')}
            </button>
          </>
        )}
      </NativePopup>
      <GamepadOverlayControls
        state={{ ...gamepad, editable: sceneEditable }}
        onRequest={(request) => {
          if (sceneEditable) setGamepad((value) => gamepadOverlayReducer(value, request));
        }}
        showButton={false}
        open={gamepadOptions}
        onOpenChange={setGamepadOptions}
        anchor={gamepadAnchor ?? frameRef.current}
        idPrefix="recorder.gamepad.controls"
      />
      {sceneMenu && (
        <SceneItemContextMenu
          open
          target={sceneMenu.target}
          currentTarget={
            sceneMenu.item === 'webcam'
              ? state.webcam
                ? webcamTarget
                : null
              : gamepad.enabled
                ? controllerTarget
                : null
          }
          entries={
            sceneMenu.item === 'gamepad'
              ? gamepadDeviceMenuEntries(gamepad).map((entry) => ({
                  ...entry,
                  label: text('Eingabegerät', 'Input device'),
                }))
              : []
          }
          point={sceneMenu.point}
          anchor={sceneMenu.anchor}
          onClose={() => setSceneMenu(null)}
          onCommand={(target, command) => {
            if (
              !sceneEditable ||
              !sameSceneItemTarget(
                target,
                sceneMenu.item === 'webcam' ? webcamTarget : controllerTarget,
              )
            )
              return false;
            if (command === 'remove') removeOverlay(sceneMenu.item);
            else if (command === 'front' || command === 'back') {
              setWebcamRevision((value) => value + 1);
              setGamepad((value) => ({ ...value, editRevision: `${value.editRevision}:stack` }));
              setFrontOverlay(
                command === 'front'
                  ? sceneMenu.item
                  : sceneMenu.item === 'webcam'
                    ? 'gamepad'
                    : 'webcam',
              );
            } else if (sceneMenu.item === 'webcam') {
              setWebcamVisible(command === 'show');
              setWebcamRevision((value) => value + 1);
            } else
              setGamepad((value) => ({
                ...value,
                outputVisible: command === 'show',
                editRevision: `${value.editRevision}:host`,
              }));
          }}
          onChoice={(entry, value) => {
            if (!sceneEditable || entry.action !== 'select-device') return false;
            setGamepad((current) =>
              gamepadOverlayReducer(current, {
                type: 'select',
                target: { ...sceneMenu.target, recordScope: true },
                action: 'select-device',
                value,
              }),
            );
          }}
        />
      )}
      {scenarioOverlay &&
        [
          'crash-report',
          'crash-report-recording',
          'crash-report-no-dump',
          'crash-report-no-folder',
          'crash-report-remember',
          'crash-report-expanded',
          'crash-report-long',
        ].includes(scenario) && (
          <CrashReportOverlay scenario={scenario} onDecision={() => setScenarioOverlay(false)} />
        )}
      {scenarioOverlay && ['whats-new', 'whats-new-post-update'].includes(scenario) && (
        <WhatsNewOverlay scenario={scenario} onDismiss={() => setScenarioOverlay(false)} />
      )}
      {state.status === 'failed' && (
        <RecordingErrorOverlay
          scenario={scenario}
          onDismiss={() => dispatch({ type: 'recover' })}
          onOpenLogs={onOpenLogs}
          failure={state.failure}
        />
      )}
      {state.status === 'recovery' && (
        <RecoveryOverlay
          scenario={scenario}
          onDismiss={() => dispatch({ type: 'recover' })}
          onContinue={() => {
            dispatch({ type: 'recover' });
            dispatch({ type: 'start' });
          }}
        />
      )}
      {notice && (
        <div className="record-toast">
          <Notice title={notice} tone="success" onClose={() => setNotice('')} />
        </div>
      )}
      <RecordSourcePicker
        open={picker}
        scenario={scenario}
        selectedId={state.sourceId}
        selectedKind={state.sourceKind}
        preferences={state.sourcePreferences}
        onPreferencesChange={(preferences) => dispatch({ type: 'source-preferences', preferences })}
        onCommit={(source) =>
          dispatch({ type: 'source', source: source.title, identity: source.id, kind: source.kind })
        }
        onRegionPreset={setRegionAspect}
        onClose={() => setPicker(false)}
      />
      {regionAspect !== undefined && (
        <div className="recorder-region-editor">
          <RegionSelection
            key={String(regionAspect)}
            scenario="empty"
            initialAspect={regionAspect ?? undefined}
            sourcePixelSize={{ width: 1920, height: 1080 }}
            onCancel={() => setRegionAspect(undefined)}
            onApply={(rect) => {
              dispatch({
                type: 'source',
                source: `Display 1 (${Math.round(rect.width * 1920)} × ${Math.round(rect.height * 1080)})`,
                identity: 'display-1',
                kind: 'region',
              });
              setRegionAspect(undefined);
            }}
          />
        </div>
      )}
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
        {deviceDialog === 'audio' ? (
          <AudioRoutingPanel
            idPrefix="recorder.audio"
            state={audioRouting}
            active={locked}
            readOnly={locked}
            onChange={(next) => {
              if (locked) return;
              if (controlledAudioRouting === undefined) setInternalAudioRouting(next);
              onAudioRoutingChange?.(next);
            }}
          />
        ) : (
          <div className="exo-stack">
            <SettingRow label={text('Gerät', 'Device')}>
              <Select
                label={text('Gerät', 'Device')}
                value={device}
                options={['Default', 'Integrated camera', 'USB camera']}
                onChange={setDevice}
              />
            </SettingRow>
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
          </div>
        )}
      </Dialog>
    </Editable>
  );
}
