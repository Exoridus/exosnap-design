import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  Button,
  Card,
  Notice,
  NumberField,
  Select,
  SettingRow,
  Switch,
  TextField,
} from '../components';
import { Editable } from '../inspector/Editable';
import { AudioRoutingPanel } from '../components/AudioRouting';
import { SettingsPresetControls } from './settings/SettingsPresets';
import {
  SettingsAdvancedFormat,
  SettingsAdvancedQuality,
  SettingsAdvancedAudio,
  SettingsMicrophoneSection,
  SettingsWebcamControls,
  SettingsWebcamPreview,
  SettingsOutputControls,
  SettingsPresenceSection,
  SettingsHotkeysSection,
  SettingsAppearanceSection,
  SettingsOverlaysSection,
  SettingsUpdatesSection,
  SettingsDeveloperSection,
} from './settings/SettingsSections';
import { useT, useText } from '../locales';
import {
  createSettingsState,
  runtimeSettings,
  setSettingsValue,
  type SettingsState,
} from '../mocks/settings';
import type { DesignGlobals } from '../tokens/theme';
import './settings.css';

export function Settings({
  scenario = 'settings-standard',
  onGlobalsChange,
  state: controlledState,
  onStateChange,
  onOpenDiagnostics,
  activeState,
}: {
  scenario?: string;
  onOpenDiagnostics?: () => void;
  /** Immutable configuration captured when the simulated recording starts. */
  activeState?: SettingsState;
  onGlobalsChange?: (value: Partial<DesignGlobals>) => void;
  state?: SettingsState;
  onStateChange?: Dispatch<SetStateAction<SettingsState>>;
}) {
  const t = useT(),
    text = useText();
  const [internalState, setInternalState] = useState(() => createSettingsState(scenario));
  const controlled = controlledState !== undefined && onStateChange !== undefined;
  const nextState = controlled ? controlledState : internalState;
  const [editingNext, setEditingNext] = useState(false);
  const controlsLocked = !!activeState && !editingNext;
  const currentState = controlsLocked
    ? {
        ...activeState,
        values: {
          ...activeState.values,
          ...Object.fromEntries(
            Object.entries(nextState.values).filter(([key]) => runtimeSettings.has(key)),
          ),
        },
      }
    : nextState;
  const { values } = currentState;
  const update = controlled ? onStateChange : setInternalState;
  const [notice, setNotice] = useState('');
  const set = (key: string, value: string | number | boolean) => {
    if (!controlsLocked || runtimeSettings.has(key))
      update((old) => setSettingsValue(old, key, value));
  };
  const sectionProps = { values, onValueChange: set, controlsLocked };
  const runtimeProps = { values, onValueChange: set, controlsLocked: false };
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = scenario.match(
      /^profile-(preset|format|quality|audio-encoding|audio|microphone|output|webcam)/,
    )?.[1];
    if (!target) return;
    const id = target === 'audio-encoding' ? 'encoding' : target;
    page.current
      ?.querySelector<HTMLElement>(`[data-editable-id="settings.${id}"]`)
      ?.scrollIntoView?.({ block: 'start' });
  }, [scenario]);
  const select = (key: string, label: string, options: string[]) => (
    <Editable
      id={`settings.field.${key}`}
      name={`${label}Select`}
      component="Select"
      source="app/quick/ExoSnap/Quick/ExoSelect.qml"
      className="settings-editable-control"
    >
      <Select
        disabled={controlsLocked && !runtimeSettings.has(key)}
        label={label}
        value={String(values[key])}
        options={options.map((option) => ({
          value: option,
          label: text(
            (
              {
                High: 'Hoch',
                Ultra: 'Ultra',
                Balanced: 'Ausgewogen',
                Low: 'Niedrig',
                Draft: 'Entwurf',
                Constant: 'Konstante Bildrate',
                Variable: 'Variable Bildrate',
              } as Record<string, string>
            )[option] ?? option,
            option,
          ),
        }))}
        onChange={(v) => set(key, v)}
      />
    </Editable>
  );
  const toggle = (key: string, label: string) => (
    <Editable
      id={`settings.switch.${key}`}
      name={`${label}Switch`}
      component="Switch"
      source="app/quick/ExoSnap/Quick/ExoSwitch.qml"
      as="span"
      className="settings-editable-control"
    >
      <Switch
        disabled={controlsLocked && !runtimeSettings.has(key)}
        label={label}
        checked={Boolean(values[key])}
        onChange={(v) => set(key, v)}
      />
    </Editable>
  );
  return (
    <Editable
      id="settings.root"
      name="SettingsPage"
      source="app/quick/ExoSnap/Quick/SettingsPage.qml"
      layout="flow"
      container
      className="settings-page exo-scroll"
    >
      <h2 className="settings-heading">{t('settings')}</h2>
      <div ref={page} className="settings-content">
        {activeState && (
          <div className="settings-active-context">
            <span>
              {editingNext
                ? text('Für die nächste Aufnahme', 'For the next recording')
                : text(
                    `Aktive Aufnahme (schreibgeschützt): ${activeState.values.preset}`,
                    `Active recording (read-only): ${activeState.values.preset}`,
                  )}
            </span>
            {controlsLocked && (
              <Switch
                label={text('Expertenmodus', 'Expert mode')}
                checked={Boolean(values.expert)}
                onChange={(value) => set('expert', value)}
              />
            )}
            <Button onClick={() => setEditingNext(!editingNext)}>
              {editingNext
                ? text('Aktive Aufnahme anzeigen', 'Show active recording')
                : text('Nächste Aufnahme bearbeiten', 'Edit next recording')}
            </Button>
          </div>
        )}
        {!controlsLocked && (
          <Editable
            id="settings.preset"
            name="SettingsPresetBar"
            source="app/quick/ExoSnap/Quick/SettingsPresetBar.qml"
            layout="flex"
            container
            className="settings-preset"
          >
            <SettingsPresetControls
              state={currentState}
              onStateChange={update}
              onNotice={setNotice}
            />
          </Editable>
        )}
        {notice && <Notice title={notice} tone="success" onClose={() => setNotice('')} />}
        <Editable
          id="settings.columns"
          name="SettingsColumns"
          layout="grid"
          container
          className="settings-columns"
        >
          <Editable
            id="settings.left"
            name="PrimarySettings"
            layout="flex"
            container
            className="settings-column"
          >
            <Editable
              id="settings.format"
              name="RecordingFormatCard"
              component="Card"
              source="app/quick/ExoSnap/Quick/SettingsFormatSection.qml"
              layout="flow"
              container
            >
              <Card
                title={t('recordingFormat')}
                subtitle={`${values.container} · ${values.videoCodec} · ${values.audioCodec} · ${values.framerate} · ${values.timing === 'Variable' ? 'VFR' : 'CFR'}`}
              >
                <SettingRow
                  label={t('container')}
                  hint={text(
                    'MKV empfohlen · MP4 am kompatibelsten',
                    'MKV recommended · MP4 most compatible',
                  )}
                >
                  {select('container', t('container'), ['MKV', 'MP4', 'WebM'])}
                </SettingRow>
                <SettingRow label={t('videoCodec')}>
                  {select('videoCodec', t('videoCodec'), ['AV1', 'H.264', 'HEVC'])}
                </SettingRow>
                <SettingRow label={t('audioCodec')}>
                  {select('audioCodec', t('audioCodec'), ['Opus', 'AAC', 'FLAC', 'PCM'])}
                </SettingRow>
                <SettingsAdvancedFormat {...sectionProps} />
              </Card>
            </Editable>
            <Editable
              id="settings.audio"
              name="AudioRoutingPanel"
              source="app/quick/ExoSnap/Quick/AudioRoutingPanel.qml"
              container
            >
              <AudioRoutingPanel
                active={!!activeState}
                readOnly={controlsLocked}
                key={scenario}
                idPrefix="settings.audio"
                initialSourceOpen={
                  scenario.startsWith('profile-audio-') && scenario.endsWith('expanded')
                }
                state={currentState.audioRouting}
                onChange={(audioRouting) =>
                  !controlsLocked &&
                  update((old) => ({
                    ...old,
                    audioRouting,
                    tracks: audioRouting.tracks.map((track) => track.name),
                    trackSources: Object.fromEntries(
                      audioRouting.tracks.map((track) => [
                        track.name,
                        audioRouting.sources.find(
                          (source) => source.id === track.routes[0]?.sourceId,
                        )?.name ?? '',
                      ]),
                    ),
                  }))
                }
              />
            </Editable>
            {values.legacyMicrophone && (
              <Editable
                id="settings.microphone"
                name="SettingsMicrophoneSection"
                source="app/quick/ExoSnap/Quick/SettingsMicrophoneSection.qml"
                container
              >
                <SettingsMicrophoneSection {...sectionProps} />
              </Editable>
            )}
            <Editable
              id="settings.output"
              name="OutputCard"
              source="app/quick/ExoSnap/Quick/SettingsOutputSection.qml"
              container
            >
              <Card
                title={t('output')}
                subtitle={text('Nativ · Einzelne Datei', 'Native · Single file')}
              >
                <SettingRow label={text('Zielordner', 'Output folder')} controlWidth={320}>
                  <TextField
                    disabled={controlsLocked}
                    label={text('Zielordner', 'Output folder')}
                    value={String(values.output)}
                    onChange={(v) => set('output', v)}
                    error={
                      values.output === ''
                        ? text('Ordner erforderlich', 'Folder is required')
                        : undefined
                    }
                  />
                </SettingRow>
                <SettingRow label={text('Dateinamensmuster', 'Filename pattern')}>
                  <TextField
                    disabled={controlsLocked}
                    label={text('Dateinamensmuster', 'Filename pattern')}
                    value={String(values.pattern)}
                    onChange={(v) => set('pattern', v)}
                  />
                </SettingRow>
                <SettingRow label={text('Wird gespeichert als', 'Saved as')} controlWidth={320}>
                  <small className="exo-mono">
                    {String(values.output)}\
                    {String(values.pattern)
                      .replaceAll('{datetime}', '2026-11-29_12-00-00')
                      .replaceAll('{app}', 'example')
                      .replaceAll('{title}', 'recording')}
                    .{String(values.container).toLowerCase()}
                  </small>
                </SettingRow>
                <SettingsOutputControls {...sectionProps} />
              </Card>
            </Editable>
            <Editable
              id="settings.presence"
              name="SettingsPresenceSection"
              source="app/quick/ExoSnap/Quick/SettingsPresenceSection.qml"
              container
            >
              <SettingsPresenceSection {...runtimeProps} />
            </Editable>
            <Editable
              id="settings.hotkeys"
              name="SettingsHotkeysSection"
              source="app/quick/ExoSnap/Quick/SettingsHotkeysSection.qml"
              container
            >
              <SettingsHotkeysSection {...sectionProps} />
            </Editable>
            <Editable
              id="settings.appearance"
              name="SettingsAppearanceSection"
              source="app/quick/ExoSnap/Quick/SettingsAppearanceSection.qml"
              container
            >
              <SettingsAppearanceSection onGlobalsChange={onGlobalsChange} />
            </Editable>
            <Editable
              id="settings.developer"
              name="SettingsDeveloperSection"
              source="app/quick/ExoSnap/Quick/SettingsDeveloperSection.qml"
              container
            >
              <SettingsDeveloperSection {...runtimeProps} onOpenDiagnostics={onOpenDiagnostics} />
            </Editable>
          </Editable>
          <Editable
            id="settings.right"
            name="SecondarySettings"
            layout="flex"
            container
            className="settings-column"
          >
            <Editable
              id="settings.quality"
              name="VideoQualityCard"
              source="app/quick/ExoSnap/Quick/SettingsQualitySection.qml"
              container
            >
              <Card title={t('videoQuality')}>
                {!values.expert &&
                  (values.rateControl === 'CQ' ? (
                    <SettingRow
                      label={t('quality')}
                      info={text(
                        'Höhere Qualität erhöht die Dateigröße.',
                        'Higher quality increases file size.',
                      )}
                    >
                      {select('quality', t('quality'), [
                        'Ultra',
                        'High',
                        'Balanced',
                        'Low',
                        'Draft',
                      ])}
                    </SettingRow>
                  ) : (
                    <SettingRow
                      label={String(values.rateControl)}
                      hint={text(
                        'Qualität wird durch die Video-Bitrate bestimmt',
                        'Quality is controlled by the video bitrate',
                      )}
                    >
                      <Button onClick={() => set('expert', true)}>
                        {text('Im Expertenmodus ändern', 'Change in Expert')}
                      </Button>
                    </SettingRow>
                  ))}
                <SettingsAdvancedQuality {...sectionProps} part="rate" />
                <SettingRow label={t('framerate')}>
                  {values.expert ? (
                    <NumberField
                      disabled={controlsLocked}
                      label={t('framerate')}
                      value={parseInt(String(values.framerate))}
                      min={1}
                      max={240}
                      suffix="fps"
                      onChange={(v) => set('framerate', `${v} fps`)}
                    />
                  ) : (
                    select('framerate', t('framerate'), [
                      '24 fps',
                      '30 fps',
                      '48 fps',
                      '50 fps',
                      '60 fps',
                      '90 fps',
                      '120 fps',
                      '144 fps',
                      '165 fps',
                      '240 fps',
                    ])
                  )}
                </SettingRow>
                <SettingRow
                  label="Frame-Timing"
                  hint={text(
                    'Konstante Bildrate · gut für den Editor',
                    'Constant frame rate · editor friendly',
                  )}
                >
                  {select('timing', 'Frame-Timing', ['Constant', 'Variable'])}
                </SettingRow>
                <SettingsAdvancedQuality {...sectionProps} part="timing" />
                <SettingRow
                  label={text('Grafikkarte', 'Encoding on')}
                  hint={text('Vom Capture-Gerät vorgegeben', 'Provided by capture device')}
                >
                  {select('gpu', text('Grafikkarte', 'Encoding on'), ['GPU 0 · Hardware'])}
                </SettingRow>
                <SettingRow label={text('Mauszeiger aufnehmen', 'Capture cursor')}>
                  {toggle('cursor', text('Mauszeiger', 'Cursor'))}
                </SettingRow>
              </Card>
            </Editable>
            <Editable
              id="settings.encoding"
              name="AudioEncodingCard"
              source="app/quick/ExoSnap/Quick/SettingsAudioEncodingSection.qml"
              container
            >
              <Card
                title={t('audioEncoding')}
                subtitle={`${values.audioCodec} · ${['FLAC', 'PCM'].includes(String(values.audioCodec)) ? values.audioBitDepth : `${values.bitrate} kbps`} · ${values.channels}`}
              >
                {!['FLAC', 'PCM'].includes(String(values.audioCodec)) && (
                  <SettingRow label={text('Audio-Bitrate', 'Audio bitrate')}>
                    <NumberField
                      disabled={controlsLocked}
                      label={text('Audio-Bitrate', 'Audio bitrate')}
                      value={Number(values.bitrate)}
                      onChange={(v) => set('bitrate', v)}
                      min={values.audioCodec === 'AAC' ? 64 : 32}
                      max={values.audioCodec === 'AAC' ? 320 : 510}
                      step={8}
                      suffix="kbps"
                    />
                  </SettingRow>
                )}
                <SettingRow
                  label={text('Kanäle', 'Channels')}
                  hint={text(
                    'Stereo erhält L/R · Mono mischt beide Kanäle',
                    'Stereo keeps L/R · Mono combines both',
                  )}
                >
                  {select('channels', text('Kanäle', 'Channels'), ['Stereo', 'Mono'])}
                </SettingRow>
                <SettingsAdvancedAudio {...sectionProps} />
              </Card>
            </Editable>
            <Editable
              id="settings.webcam"
              name="WebcamCard"
              source="app/quick/ExoSnap/Quick/SettingsWebcamSection.qml"
              container
            >
              <Card title={t('webcam')}>
                <SettingsWebcamPreview {...sectionProps} />
                <SettingRow label={text('Webcam einbeziehen', 'Include webcam')}>
                  {toggle('webcam', t('webcam'))}
                </SettingRow>
                <SettingRow label={text('Gerät', 'Device')}>
                  {select('webcamDevice', t('webcam'), [
                    'Integrated Camera',
                    'USB Camera',
                    'Virtual Camera',
                  ])}
                </SettingRow>
                <SettingsWebcamControls {...sectionProps} />
              </Card>
            </Editable>
            <Editable
              id="settings.overlays"
              name="SettingsOverlaysSection"
              source="app/quick/ExoSnap/Quick/SettingsOverlaysSection.qml"
              container
            >
              <SettingsOverlaysSection {...runtimeProps} />
            </Editable>
            <Editable
              id="settings.updates"
              name="SettingsUpdatesSection"
              source="app/quick/ExoSnap/Quick/SettingsUpdatesSection.qml"
              container
            >
              <SettingsUpdatesSection {...sectionProps} />
            </Editable>
          </Editable>
        </Editable>
      </div>
    </Editable>
  );
}
