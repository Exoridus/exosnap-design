import { useState, type Dispatch, type SetStateAction } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  IconButton,
  Menu,
  Notice,
  NumberField,
  Select,
  SettingRow,
  Slider,
  Switch,
  TextField,
} from '../components';
import { Editable } from '../inspector/Editable';
import { useT, useText } from '../locales';
import { createSettingsState, type SettingsState } from '../mocks/settings';
import {
  useTheme,
  type Accent,
  type DesignGlobals,
  type Locale,
  type Theme,
} from '../tokens/theme';
import './settings.css';

export function Settings({
  scenario = 'settings-standard',
  onGlobalsChange,
  state: controlledState,
  onStateChange,
}: {
  scenario?: string;
  onGlobalsChange?: (value: Partial<DesignGlobals>) => void;
  state?: SettingsState;
  onStateChange?: Dispatch<SetStateAction<SettingsState>>;
}) {
  const t = useT(),
    text = useText(),
    globals = useTheme();
  const [internalState, setInternalState] = useState(() => createSettingsState(scenario));
  const controlled = controlledState !== undefined && onStateChange !== undefined;
  const { values, tracks, trackSources } = controlled ? controlledState : internalState;
  const update = controlled ? onStateChange : setInternalState;
  const setTracks = (change: (tracks: string[]) => string[]) =>
    update((old) => ({ ...old, tracks: change(old.tracks) }));
  const setTrackSources = (change: (sources: Record<string, string>) => Record<string, string>) =>
    update((old) => ({ ...old, trackSources: change(old.trackSources) }));
  const [notice, setNotice] = useState('');
  const set = (key: string, value: string | number | boolean) =>
    update((old) => ({ ...old, values: { ...old.values, [key]: value } }));
  const select = (key: string, label: string, options: string[]) => (
    <Editable
      id={`settings.field.${key}`}
      name={`${label}Select`}
      component="Select"
      source="app/quick/ExoSnap/Quick/ExoSelect.qml"
      className="settings-editable-control"
    >
      <Select
        label={label}
        value={String(values[key])}
        options={options}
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
      <Switch label={label} checked={Boolean(values[key])} onChange={(v) => set(key, v)} />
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
      <div className="settings-content">
        <Editable
          id="settings.preset"
          name="SettingsPresetBar"
          layout="flex"
          container
          className="settings-preset"
        >
          <strong>Preset</strong>
          <Select
            label="Preset"
            value={String(values.preset)}
            options={['Default', 'Gameplay', 'Tutorial', 'Design review']}
            onChange={(v) => set('preset', v)}
          />
          <Button
            onClick={() => {
              set('preset', 'Design review');
              setNotice(text('Preset-Kopie gespeichert', 'Preset copy saved'));
            }}
          >
            {text('Kopie speichern…', 'Save a copy…')}
          </Button>
          <Menu
            label={text('Preset-Aktionen', 'Preset actions')}
            items={[
              {
                label: text('Standard wiederherstellen', 'Restore default'),
                icon: 'refresh',
                onClick: () => set('preset', 'Default'),
              },
              {
                label: text('Preset exportieren', 'Export preset'),
                icon: 'send',
                onClick: () => {
                  const blob = new Blob([JSON.stringify(values, null, 2)], {
                    type: 'application/json',
                  });
                  const a = document.createElement('a');
                  a.href = URL.createObjectURL(blob);
                  a.download = 'exosnap-settings.json';
                  a.click();
                  URL.revokeObjectURL(a.href);
                },
              },
            ]}
          />
          <span className="exo-spacer" />
          <Switch
            label={text('Expertenmodus', 'Expert mode')}
            checked={Boolean(values.expert)}
            onChange={(v) => set('expert', v)}
          />
        </Editable>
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
                subtitle={`${values.container} · ${values.videoCodec} · ${values.audioCodec} · ${values.framerate} · CFR`}
              >
                <SettingRow
                  label={t('container')}
                  hint={text(
                    'MKV empfohlen · MP4 am kompatibelsten',
                    'MKV recommended · MP4 most compatible',
                  )}
                >
                  {select('container', t('container'), ['MKV', 'MP4', 'MOV'])}
                </SettingRow>
                <SettingRow label={t('videoCodec')}>
                  {select('videoCodec', t('videoCodec'), ['AV1', 'H.264', 'HEVC'])}
                </SettingRow>
                <SettingRow label={t('audioCodec')}>
                  {select('audioCodec', t('audioCodec'), ['Opus', 'AAC', 'FLAC'])}
                </SettingRow>
              </Card>
            </Editable>
            <Editable
              id="settings.audio"
              name="AudioRoutingCard"
              component="Card"
              source="app/quick/ExoSnap/Quick/SettingsAudioSourcesSection.qml"
              container
            >
              <Card
                title={t('audioTracks')}
                action={
                  <Button
                    size="compact"
                    icon="plus"
                    onClick={() =>
                      setTracks((v) => {
                        let index = 1;
                        while (v.includes(`Audio ${index}`)) index++;
                        return [...v, `Audio ${index}`];
                      })
                    }
                  >
                    {text('Spur', 'Track')}
                  </Button>
                }
              >
                {tracks.map((name, i) => (
                  <div className="settings-audio-track" key={name}>
                    <span className="exo-mono exo-muted">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <div className="exo-row">
                        <strong>{name}</strong>
                        <span className="exo-spacer" />
                        <Menu
                          label={`${name} options`}
                          items={[
                            {
                              label: text('Entfernen', 'Remove'),
                              icon: 'trash',
                              onClick: () => setTracks((v) => v.filter((x) => x !== name)),
                            },
                          ]}
                        />
                      </div>
                      <div className="exo-row">
                        <Button
                          icon={i === 0 ? 'speaker' : 'mic'}
                          size="compact"
                          onClick={() =>
                            setTrackSources((old) => ({
                              ...old,
                              [name]: old[name] === 'Microphone' ? 'System' : 'Microphone',
                            }))
                          }
                        >
                          {trackSources[name] === 'Microphone'
                            ? t('microphone')
                            : (trackSources[name] ?? 'System')}
                        </Button>
                        <Button
                          size="compact"
                          quiet
                          icon="plus"
                          onClick={() =>
                            setTrackSources((old) => ({
                              ...old,
                              [name]:
                                old[name] === 'System + Microphone'
                                  ? 'System'
                                  : 'System + Microphone',
                            }))
                          }
                        >
                          {t('source')}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </Card>
            </Editable>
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
                <SettingRow label={text('Zielordner', 'Output folder')}>
                  <TextField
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
                    label={text('Dateinamensmuster', 'Filename pattern')}
                    value={String(values.pattern)}
                    onChange={(v) => set('pattern', v)}
                  />
                </SettingRow>
                <SettingRow label={text('Wird gespeichert als', 'Saved as')}>
                  <small className="exo-mono">/Videos/ExoSnap/session.mkv</small>
                </SettingRow>
              </Card>
            </Editable>
            <Editable id="settings.presence" name="PresenceCard" container>
              <Card title={text('Verhalten', 'Behavior')}>
                <SettingRow label={text('In den Infobereich minimieren', 'Minimize to tray')}>
                  {toggle('tray', text('Infobereich', 'Tray'))}
                </SettingRow>
                <SettingRow label={text('Mit Windows starten', 'Start with Windows')}>
                  {toggle('startup', text('Autostart', 'Launch at startup'))}
                </SettingRow>
                <SettingRow label={text('Status anzeigen', 'Show presence')}>
                  {toggle('presence', text('Status anzeigen', 'Show presence'))}
                </SettingRow>
              </Card>
            </Editable>
            <Editable id="settings.hotkeys" name="HotkeysCard" container>
              <Card title={t('hotkeys')}>
                {(['start', 'pause', 'stop'] as const).map((key) => (
                  <SettingRow key={key} label={t(key)}>
                    <TextField
                      label={t(key)}
                      value={String(values[key])}
                      onChange={(v) => set(key, v)}
                    />
                  </SettingRow>
                ))}
              </Card>
            </Editable>
            <Editable
              id="settings.appearance"
              name="AppearanceCard"
              source="app/quick/ExoSnap/Quick/SettingsAppearanceSection.qml"
              container
            >
              <Card title={t('appearance')}>
                <SettingRow label={t('theme')}>
                  <Select
                    label={t('theme')}
                    value={globals.theme}
                    options={[
                      { value: 'dark', label: t('dark') },
                      { value: 'light', label: t('light') },
                    ]}
                    onChange={(v) => onGlobalsChange?.({ theme: v as Theme })}
                  />
                </SettingRow>
                <SettingRow label={t('accent')}>
                  <Select
                    label={t('accent')}
                    value={globals.accent}
                    options={['aqua', 'sky', 'violet', 'magenta']}
                    onChange={(v) => onGlobalsChange?.({ accent: v as Accent })}
                  />
                </SettingRow>
                <SettingRow label={t('language')}>
                  <Select
                    label={t('language')}
                    value={globals.locale}
                    options={[
                      { value: 'de', label: 'Deutsch' },
                      { value: 'en', label: 'English' },
                    ]}
                    onChange={(v) => onGlobalsChange?.({ locale: v as Locale })}
                  />
                </SettingRow>
              </Card>
            </Editable>
            {values.expert && (
              <Card title={text('Entwickler & Support', 'Developer & support')}>
                <Button
                  icon="copy"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        JSON.stringify(
                          { ...values, tracks, trackSources, synthetic: true },
                          null,
                          2,
                        ),
                      );
                      setNotice(
                        text(
                          'Anonymisierte Konfiguration kopiert',
                          'Sanitized configuration copied',
                        ),
                      );
                    } catch {
                      setNotice(
                        text(
                          'Zwischenablage nicht verfügbar. Nutze den JSON-Export.',
                          'Clipboard unavailable. Use the JSON export.',
                        ),
                      );
                    }
                  }}
                >
                  {text('Konfiguration kopieren', 'Copy configuration')}
                </Button>
                <p className="exo-muted" style={{ marginTop: 12 }}>
                  {text(
                    'Simulation mit synthetischen Geräten.',
                    'Simulation with synthetic devices.',
                  )}
                </p>
              </Card>
            )}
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
                <SettingRow
                  label={t('quality')}
                  info={text(
                    'Höhere Qualität erhöht die Dateigröße.',
                    'Higher quality increases file size.',
                  )}
                >
                  {select('quality', t('quality'), ['Balanced', 'High', 'Very high', 'Lossless'])}
                </SettingRow>
                <SettingRow label={t('framerate')}>
                  {select('framerate', t('framerate'), ['30 fps', '60 fps', '120 fps', '144 fps'])}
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
                <SettingRow
                  label={text('Grafikkarte', 'Graphics card')}
                  hint={text('Vom Capture-Gerät vorgegeben', 'Provided by capture device')}
                >
                  {select('gpu', text('Grafikkarte', 'Graphics card'), [
                    'GPU 0 · Hardware',
                    'Software encoder',
                  ])}
                </SettingRow>
                <SettingRow label={text('Mauszeiger aufnehmen', 'Capture cursor')}>
                  {toggle('cursor', text('Mauszeiger', 'Cursor'))}
                </SettingRow>
                {values.expert && (
                  <Slider
                    label="Constant quality"
                    value={Number(values.cq)}
                    onChange={(v) => set('cq', v)}
                    min={0}
                    max={51}
                  />
                )}
              </Card>
            </Editable>
            <Editable id="settings.encoding" name="AudioEncodingCard" container>
              <Card
                title={t('audioEncoding')}
                subtitle={`${values.audioCodec} · ${values.bitrate} kbps · ${values.channels}`}
              >
                <SettingRow label={text('Audio-Bitrate', 'Audio bitrate')}>
                  <NumberField
                    label={text('Audio-Bitrate', 'Audio bitrate')}
                    value={Number(values.bitrate)}
                    onChange={(v) => set('bitrate', v)}
                    min={32}
                    max={512}
                    step={16}
                    suffix="kbps"
                  />
                </SettingRow>
                <SettingRow
                  label={text('Kanäle', 'Channels')}
                  hint={text(
                    'Stereo erhält L/R · Mono mischt beide Kanäle',
                    'Stereo keeps L/R · Mono combines both',
                  )}
                >
                  {select('channels', text('Kanäle', 'Channels'), ['Stereo', 'Mono'])}
                </SettingRow>
                <SettingRow label="Brickwall-Limiter">
                  {toggle('limiter', 'Brickwall-Limiter')}
                </SettingRow>
              </Card>
            </Editable>
            <Editable id="settings.webcam" name="WebcamCard" container>
              <Card title={t('webcam')}>
                <SettingRow label={text('Webcam aufnehmen', 'Capture webcam')}>
                  {toggle('webcam', t('webcam'))}
                </SettingRow>
                <SettingRow label={text('Gerät', 'Device')}>
                  {select('webcamDevice', t('webcam'), [
                    'Integrated Camera',
                    'USB Camera',
                    'Virtual Camera',
                  ])}
                </SettingRow>
                {values.webcam && (
                  <Notice
                    tone="neutral"
                    title={text('Webcam-Overlay aktiv', 'Webcam overlay enabled')}
                  >
                    {text(
                      'Position und Größe können in der Vorschau angepasst werden.',
                      'Position and size can be adjusted in the preview.',
                    )}
                  </Notice>
                )}
              </Card>
            </Editable>
            <Editable id="settings.overlays" name="OverlayCard" container>
              <Card title="Overlays">
                <SettingRow label={text('Tastatureingaben', 'Keystrokes')}>
                  {toggle('keys', text('Tastatureingaben', 'Keystrokes'))}
                </SettingRow>
                <SettingRow label="Gamepad">{toggle('gamepad', 'Gamepad')}</SettingRow>
                <Checkbox
                  label={text('Nur während der Aufnahme anzeigen', 'Show only while recording')}
                  checked={Boolean(values.presence)}
                  onChange={(v) => set('presence', v)}
                />
              </Card>
            </Editable>
            <Editable id="settings.updates" name="UpdatesCard" container>
              <Card title={t('updates')}>
                <SettingRow label={text('Automatisch prüfen', 'Check automatically')}>
                  {toggle('updates', text('Automatisch prüfen', 'Check automatically'))}
                </SettingRow>
                <SettingRow label={text('Update-Kanal', 'Update channel')}>
                  {select('updateChannel', text('Update-Kanal', 'Update channel'), [
                    'Stable',
                    'Preview',
                  ])}
                </SettingRow>
                <div className="exo-row" style={{ marginTop: 16 }}>
                  <Badge tone="success">v0.11.0</Badge>
                  <span className="exo-spacer" />
                  <IconButton
                    icon="refresh"
                    label={text('Nach Updates suchen', 'Check for updates')}
                    onClick={() =>
                      setNotice(
                        text(
                          'Du verwendest die aktuelle Referenzversion.',
                          'You are using the current reference version.',
                        ),
                      )
                    }
                  />
                </div>
              </Card>
            </Editable>
          </Editable>
        </Editable>
      </div>
    </Editable>
  );
}
