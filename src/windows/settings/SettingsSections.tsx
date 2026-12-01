import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  Menu,
  Notice,
  NumberField,
  SegmentedControl,
  Select,
  SettingRow,
  Slider,
  Switch,
} from '../../components';
import { HotkeyCaptureField } from '../../components/HotkeyCaptureField';
import { useText } from '../../locales';
import {
  useTheme,
  type Accent,
  type DesignGlobals,
  type Locale,
  type Theme,
} from '../../tokens/theme';
import nativeTokens from '../../tokens/native-tokens.json';
import './settings-sections.css';

export interface SettingsSectionProps {
  values: Record<string, string | number | boolean>;
  onValueChange: (key: string, value: string | number | boolean) => void;
  controlsLocked?: boolean;
}
type SettingsOption =
  string | { value: string; label: string; disabled?: boolean; reason?: string };
function useFields({ values: v, onValueChange: set, controlsLocked }: SettingsSectionProps) {
  const text = useText();
  return {
    v,
    set,
    text,
    select: (key: string, label: string, options: SettingsOption[], hint?: string) => {
      const choices = options.map((option) =>
        typeof option === 'string' ? { value: option, label: option } : option,
      );
      return (
        <SettingRow key={key} label={label} hint={hint}>
          <label className="exo-field exo-select">
            <span>{label}</span>
            <span className="exo-select-wrap">
              <select
                disabled={controlsLocked}
                aria-label={label}
                value={String(v[key] ?? choices[0]?.value)}
                onChange={(event) => {
                  const choice = choices.find(
                    (option) => option.value === event.currentTarget.value,
                  );
                  if (choice && !choice.disabled)
                    set(key, typeof v[key] === 'number' ? Number(choice.value) : choice.value);
                }}
              >
                {choices.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                    title={option.reason}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
              <span className="exo-chevron" aria-hidden="true" />
            </span>
          </label>
        </SettingRow>
      );
    },
    toggle: (key: string, label: string, hint?: string) => (
      <SettingRow key={key} label={label} hint={hint}>
        <Switch
          disabled={controlsLocked}
          label={label}
          checked={Boolean(v[key])}
          onChange={(value) => set(key, value)}
        />
      </SettingRow>
    ),
    number: (
      key: string,
      label: string,
      min: number,
      max: number,
      suffix = '',
      step = 1,
      errorText = '',
    ) => (
      <SettingRow key={`${controlsLocked ? 'active' : 'editable'}:${key}`} label={label}>
        <NumberField
          disabled={controlsLocked}
          label={label}
          value={Number(v[key])}
          min={min}
          max={max}
          step={step}
          suffix={suffix}
          errorText={errorText}
          onChange={(value) => set(key, value)}
        />
      </SettingRow>
    ),
  };
}

export function SettingsGroupToggle({
  label,
  hint,
  initialOpen = false,
  children,
}: {
  label: string;
  hint?: string;
  initialOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(initialOpen);
  const text = useText();
  return (
    <section className="settings-group">
      <SettingRow label={label} hint={hint}>
        <Button size="compact" quiet aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? text('Ausblenden', 'Hide') : text('Konfigurieren', 'Configure')}
        </Button>
      </SettingRow>
      {open && <div className="settings-group-content">{children}</div>}
    </section>
  );
}

export function SettingsAdvancedFormat(props: SettingsSectionProps) {
  const { v, text, select, toggle, number } = useFields(props);
  if (!v.expert && !v.hdrDisplayPresent) return null;
  return (
    <>
      {v.expert && (
        <>
          {v.videoCodec !== 'H.264' &&
            select('bitDepth', text('Video-Bittiefe', 'Video bit depth'), [
              '8-bit',
              {
                value: '10-bit',
                label: '10-bit',
                disabled: v.chroma === '4:4:4',
                reason: text('10-Bit benötigt 4:2:0.', '10-bit requires 4:2:0.'),
              },
            ])}
          {v.videoCodec !== 'AV1' &&
            select('chroma', text('Chroma-Subsampling', 'Chroma subsampling'), [
              '4:2:0',
              {
                value: '4:4:4',
                label: '4:4:4',
                disabled: v.bitDepth === '10-bit',
                reason: text(
                  '4:4:4 benötigt 8-Bit-H.264 oder HEVC.',
                  '4:4:4 requires 8-bit H.264 or HEVC.',
                ),
              },
            ])}
          {select('colourRange', text('Farbbereich', 'Colour range'), [
            { value: 'Limited', label: 'Limited (TV)' },
            { value: 'Full', label: 'Full (PC)' },
          ])}
        </>
      )}
      {v.hdrDisplayPresent &&
        select('hdr', text('HDR-Verarbeitung', 'HDR handling'), [
          'Tone-map to SDR',
          {
            value: 'Record native HDR10',
            label: 'Record native HDR10',
            disabled: v.videoCodec === 'H.264',
            reason: text(
              'Natives HDR10 benötigt HEVC oder AV1.',
              'Native HDR10 requires HEVC or AV1.',
            ),
          },
        ])}
      {v.expert && (
        <>
          {select(
            'nvencPreset',
            'NVENC preset',
            ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'],
            text('P1 am schnellsten · P7 beste Qualität', 'P1 fastest · P7 best quality'),
          )}
          {select('bFrames', 'B-frames', [
            { value: '0', label: text('Aus', 'Off') },
            '1',
            '2',
            '3',
            '4',
          ])}
          {Number(v.bFrames) > 0 &&
            select('bRef', text('B-Frame-Referenzmodus', 'B-frame reference mode'), [
              'Off',
              'Every B-frame',
              'Middle B-frame',
            ])}
          {select('lookahead', 'Lookahead', ['Auto', 'Off', 'On'])}
          {v.lookahead === 'On' &&
            number('lookaheadDepth', text('Lookahead-Tiefe', 'Lookahead depth'), 1, 16)}
          {toggle('spatialAq', 'Spatial AQ')}
          {toggle('temporalAq', 'Temporal AQ')}
          {select('multipass', 'Multipass', [
            'Single pass',
            'Quarter-resolution multipass',
            'Full-resolution multipass',
          ])}
        </>
      )}
    </>
  );
}

export function SettingsAdvancedQuality(
  props: SettingsSectionProps & { part?: 'rate' | 'timing' },
) {
  const { v, text, select, number } = useFields(props);
  if (!v.expert) return null;
  return (
    <>
      {props.part !== 'timing' && (
        <>
          {select('rateControl', text('Ratensteuerung', 'Rate control'), ['CQ', 'VBR', 'CBR'])}
          {v.rateControl === 'CQ'
            ? number('cq', text('Konstante Qualität (CQ)', 'Constant quality (CQ)'), 1, 51)
            : number(
                'videoBitrate',
                text('Video-Bitrate', 'Video bitrate'),
                1000,
                200000,
                'kbps',
                1000,
              )}
        </>
      )}
      {props.part !== 'rate' && (
        <>
          {select('pacing', text('Frame-Pacing', 'Frame pacing'), ['Smooth', 'Newest'])}
          {select('keyframe', text('Keyframe-Intervall', 'Keyframe interval'), [
            '2 seconds',
            '1 second',
            '0.5 seconds',
          ])}
        </>
      )}
    </>
  );
}

export function SettingsAdvancedAudio(props: SettingsSectionProps) {
  const { v, text, select, number, toggle } = useFields(props);
  return (
    <>
      {v.expert &&
        v.audioCodec !== 'Opus' &&
        select('sampleRate', text('Abtastrate', 'Sample rate'), ['44.1 kHz', '48 kHz', '96 kHz'])}
      {['FLAC', 'PCM'].includes(String(v.audioCodec)) &&
        select(
          'audioBitDepth',
          text('Audio-Bittiefe', 'Audio bit depth'),
          v.audioCodec === 'PCM' ? ['16-bit', '24-bit', '32-bit'] : ['16-bit', '24-bit'],
        )}
      {v.audioCodec === 'FLAC' &&
        number('flacCompression', text('FLAC-Kompression', 'FLAC compression'), 0, 8)}
      {toggle('limiter', text('Brickwall-Limiter', 'Brickwall limiter'))}
      {v.expert &&
        v.limiter &&
        number('limiterCeiling', text('Limiter-Obergrenze', 'Limiter ceiling'), -12, 0, 'dBFS', 1)}
      {v.expert &&
        v.audioCodec === 'PCM' &&
        v.audioBitDepth === '32-bit' &&
        toggle('pcmFloat', '32-bit float PCM')}
      {v.expert && v.audioCodec === 'Opus' && (
        <>
          {select('opusFrame', text('Opus-Frame-Dauer', 'Opus frame duration'), [
            '20 ms',
            '10 ms',
            '5 ms',
            '2.5 ms',
          ])}
          {number('opusComplexity', text('Opus-Komplexität', 'Opus complexity'), 0, 10)}
        </>
      )}
      {v.expert &&
        toggle('clockSlaving', text('A/V-Taktsynchronisierung', 'Audio/video clock slaving'))}
    </>
  );
}

export function SettingsMicDspGroup(props: SettingsSectionProps) {
  const { v, text, toggle, number } = useFields(props);
  return (
    <>
      {toggle(
        'micHpf',
        text('Hochpassfilter', 'High-pass filter'),
        text('Entfernt Rumpeln unterhalb der Grenzfrequenz', 'Removes rumble below the cutoff'),
      )}
      {v.micHpf &&
        number('micCutoff', text('Grenzfrequenz', 'Cutoff frequency'), 20, 400, 'Hz', 10)}
      {toggle('micGate', text('Rauschgate', 'Noise gate'))}
      {v.micGate && number('micThreshold', text('Gate-Schwelle', 'Gate threshold'), -80, 0, 'dB')}
      {toggle('micAgc', text('Automatische Verstärkungsregelung', 'Automatic gain control'))}
      {v.micAgc &&
        number('micTarget', text('AGC-Ziellautstärke', 'AGC target loudness'), -40, 0, 'dB')}
      {toggle('micNoise', text('RNNoise-Rauschunterdrückung', 'RNNoise suppression'))}
    </>
  );
}

export function SettingsMicrophoneSection(props: SettingsSectionProps) {
  const { v, text, select, number } = useFields(props);
  return (
    <Card title={text('Mikrofon', 'Microphone')} subtitle={String(v.microphoneDevice)}>
      {select('microphoneDevice', text('Mikrofongerät', 'Microphone device'), [
        'Default microphone',
        'USB microphone',
        'No microphone',
      ])}
      {v.microphoneDevice === 'No microphone' ? (
        <Notice title={text('Kein Mikrofon angeschlossen', 'No microphone connected')}>
          {text(
            'Schließe ein Mikrofon an, und es erscheint hier automatisch.',
            'Connect a microphone and it appears here on its own.',
          )}
        </Notice>
      ) : (
        <>
          {select('microphoneChannels', text('Mikrofonkanäle', 'Microphone channels'), [
            'Auto',
            'Preserve stereo',
            'Mono mix',
            'Left channel',
            'Right channel',
          ])}
          {number('microphoneGain', text('Mikrofonverstärkung', 'Microphone gain'), -12, 12, 'dB')}
          <SettingsGroupToggle
            label={text('Nachbearbeitung', 'Post-processing')}
            initialOpen={Boolean(v.groupsExpanded)}
          >
            <SettingsMicDspGroup {...props} />
          </SettingsGroupToggle>
        </>
      )}
    </Card>
  );
}

export function SettingsChromaSlider({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <SettingRow label={label}>
      <div className="settings-chroma-slider">
        <Slider
          label={label}
          value={value}
          min={0}
          max={100}
          step={1}
          disabled={disabled}
          onChange={onChange}
        />
        <output>{value} %</output>
      </div>
    </SettingRow>
  );
}

export function SettingsWebcamPreview({ values }: SettingsSectionProps) {
  const text = useText();
  return (
    <div
      className="settings-camera-preview"
      role="img"
      aria-label={text('Synthetische Kameravorschau', 'Synthetic camera preview')}
      data-mirrored={Boolean(values.webcamMirror)}
    >
      {values.webcam ? (
        <>
          <div
            className="settings-camera-person"
            style={{ opacity: Number(values.webcamOpacity) / 100 }}
          />
          <span>{text('Kamerabeispiel', 'Camera fixture')}</span>
        </>
      ) : (
        <p>
          {text(
            'Webcam ist nicht in der Aufnahme enthalten',
            'Webcam is not included in the recording',
          )}
        </p>
      )}
    </div>
  );
}

export function SettingsWebcamControls(props: SettingsSectionProps) {
  const { v, set, text, select, toggle, number } = useFields(props);
  return (
    <>
      {select('webcamFormat', text('Aufnahmeformat', 'Capture format'), [
        '1280 × 720 · 30 fps',
        '1920 × 1080 · 30 fps',
        '640 × 480 · 60 fps',
      ])}
      {toggle('webcamMirror', text('Bild spiegeln', 'Mirror image'))}
      <SettingsChromaSlider
        disabled={props.controlsLocked}
        label={text('Overlay-Deckkraft', 'Overlay opacity')}
        value={Number(v.webcamOpacity)}
        onChange={(value) => set('webcamOpacity', value)}
      />
      {toggle(
        'chromaKey',
        text('Chroma-Key', 'Chroma key'),
        text('Entfernt einen einfarbigen Hintergrund', 'Removes a solid-colour backdrop'),
      )}
      {v.chromaKey && (
        <>
          <SettingRow label={text('Schlüsselfarbe', 'Key colour')}>
            <input
              disabled={props.controlsLocked}
              type="color"
              aria-label={text('Chroma-Key-Farbe', 'Chroma key colour')}
              value={String(v.keyColour)}
              onChange={(event) => set('keyColour', event.target.value)}
            />
          </SettingRow>
          {(['tolerance', 'softness', 'spill'] as const).map((key) => (
            <SettingsChromaSlider
              disabled={props.controlsLocked}
              key={key}
              label={
                key === 'tolerance'
                  ? text('Toleranz', 'Tolerance')
                  : key === 'softness'
                    ? text('Weichheit', 'Softness')
                    : text('Spill-Reduktion', 'Spill reduction')
              }
              value={Number(v[key])}
              onChange={(value) => set(key, value)}
            />
          ))}
        </>
      )}
      <SettingsGroupToggle
        label={text('Kamerabild', 'Camera image')}
        hint={text('Kamera-Standardwerte', 'Camera defaults')}
        initialOpen={Boolean(v.groupsExpanded)}
      >
        {number('cameraBrightness', text('Helligkeit', 'Brightness'), -64, 64)}
        {number('cameraContrast', text('Kontrast', 'Contrast'), 0, 100)}
        {toggle('cameraAuto', text('Automatische Belichtung', 'Automatic exposure'))}
        {!v.cameraAuto && number('cameraExposure', text('Belichtung', 'Exposure'), -13, 0)}
        <Button
          disabled={props.controlsLocked}
          quiet
          onClick={() => {
            set('cameraBrightness', 0);
            set('cameraContrast', 50);
            set('cameraExposure', -5);
            set('cameraAuto', true);
          }}
        >
          {text('Kamera-Standardwerte wiederherstellen', 'Reset to camera defaults')}
        </Button>
      </SettingsGroupToggle>
    </>
  );
}

export function SettingsOutputControls(props: SettingsSectionProps) {
  const { v, set, text, select, number, toggle } = useFields(props);
  const [folderOpen, setFolderOpen] = useState(false);
  const customValidation =
    !Number(v.outputWidth) || !Number(v.outputHeight)
      ? text('Gib eine Breite und eine Höhe ein.', 'Enter a width and a height.')
      : Number(v.outputWidth) % 2 || Number(v.outputHeight) % 2
        ? text(
            'Breite und Höhe müssen gerade Zahlen sein.',
            'Width and height must be even numbers.',
          )
        : '';
  return (
    <>
      <div className="settings-output-tools">
        <Button
          disabled={props.controlsLocked}
          size="compact"
          icon="folder"
          onClick={() => setFolderOpen(true)}
        >
          {text('Ordner auswählen', 'Choose folder')}
        </Button>
        <Menu
          label={text('Platzhalter einfügen', 'Insert placeholder')}
          items={[
            '{datetime}',
            '{date}',
            '{time}',
            '{app}',
            '{title}',
            '{display}',
            '{codec}',
            '{container}',
          ].map((token) => ({
            label: token,
            disabled: props.controlsLocked,
            onClick: () => set('pattern', String(v.pattern) + token),
          }))}
        />
      </div>
      {select(
        'resolution',
        text('Ausgabeauflösung', 'Output resolution'),
        ['Native', '3840 × 2160', '2560 × 1440', '1920 × 1080', '1280 × 720', 'Custom'],
        text('Herunterskalieren kodiert neu', 'Downscaling re-encodes'),
      )}
      {v.resolution === 'Custom' && (
        <div className="settings-custom-resolution">
          {number(
            'outputWidth',
            text('Ausgabebreite', 'Output width'),
            0,
            15360,
            'px',
            2,
            customValidation,
          )}
          {number(
            'outputHeight',
            text('Ausgabehöhe', 'Output height'),
            0,
            8640,
            'px',
            2,
            customValidation,
          )}
        </div>
      )}
      {toggle('splitTime', text('Aufnahme aufteilen', 'Split recording'))}
      {v.splitTime &&
        select('splitMode', text('Teilungsintervall', 'Split interval'), [
          'Every 15 minutes',
          'Every 30 minutes',
          'Every 60 minutes',
          'Custom',
        ])}
      {v.splitTime &&
        v.splitMode === 'Custom' &&
        number(
          'splitInterval',
          text('Benutzerdefiniertes Intervall', 'Custom interval'),
          1,
          1440,
          'min',
        )}
      {toggle('splitSize', text('Nach Größe aufteilen', 'Split by size'))}
      {v.splitSize &&
        number('segmentSize', text('Segmentgröße', 'Segment size'), 50, 1048576, 'MiB', 50)}
      <Dialog
        open={folderOpen}
        title={text('Ausgabeordner auswählen', 'Choose output folder')}
        onClose={() => setFolderOpen(false)}
      >
        <p className="exo-muted">
          {text(
            'Simulierter nativer Ordnerdialog. Es wird kein Dateisystem geöffnet.',
            'Simulated native folder dialog. No filesystem is accessed.',
          )}
        </p>
        {['C:\\Videos\\ExoSnap', 'D:\\Recordings', 'C:\\Videos\\Tutorials'].map((folder) => (
          <Button
            key={folder}
            icon="folder"
            onClick={() => {
              set('output', folder);
              setFolderOpen(false);
            }}
          >
            {folder}
          </Button>
        ))}
      </Dialog>
    </>
  );
}

export function SettingsPresenceSection(props: SettingsSectionProps) {
  const { v, text, select, toggle } = useFields(props);
  return (
    <Card title={text('App-Verhalten', 'App behaviour')}>
      {select(
        'previewFrameRate',
        text('Vorschaubildrate', 'Preview frame rate'),
        [
          'Off',
          ...[15, 30, 60, 120].map((fps) => ({
            value: `${fps} fps`,
            label: `${fps} fps`,
            disabled: Number(v.maxFrameRate) > 0 && fps > Number(v.maxFrameRate),
            reason: text(
              'Schneller als das schnellste angeschlossene Display.',
              'Faster than the fastest attached display.',
            ),
          })),
        ],
        text(
          'Nur Vorschau · die Aufnahme bleibt unverändert',
          'Preview only · the recording is unaffected',
        ),
      )}
      {toggle(
        'notifications',
        text('Benachrichtigungen', 'Notifications'),
        text('Gespeichert, wenig Speicher, gestoppt', 'Saved, low disk space, stopped'),
      )}
      {toggle(
        'tray',
        text('ExoSnap in den Infobereich minimieren', 'Minimize ExoSnap to the system tray'),
      )}
      {toggle(
        'hideWindow',
        text('ExoSnap vor Bildschirmaufnahmen verbergen', 'Hide ExoSnap from screen capture'),
        text(
          'In Anrufen, Bildschirmfreigaben und Screenshots verborgen',
          'Hidden in calls, screen sharing and screenshots',
        ),
      )}
    </Card>
  );
}

export function SettingsHotkeysSection({
  values,
  onValueChange,
  controlsLocked,
}: SettingsSectionProps) {
  const text = useText();
  const labels = {
    start: text('Aufnahme starten / stoppen', 'Start / Stop recording'),
    pause: text('Pause / Fortsetzen', 'Pause / Resume'),
    captureFrame: text('Standbild aufnehmen', 'Capture frame'),
    addMarker: text('Markierung setzen', 'Add marker'),
    splitRecording: text('Aufnahme teilen', 'Split recording'),
  };
  return (
    <Card title={text('Tastenkürzel', 'Hotkeys')}>
      {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
        <SettingRow key={key} label={labels[key]}>
          <HotkeyCaptureField
            disabled={controlsLocked}
            label={`${key === 'start' ? text('Start', 'Start') : key === 'pause' ? text('Pause', 'Pause') : labels[key]} ${text('Tastenkürzel', 'shortcut')}`}
            value={String(values[key])}
            onChange={(value) => onValueChange(key, value)}
            validate={(binding) =>
              Object.keys(labels).some((other) => other !== key && values[other] === binding)
                ? text(
                    'Diese Tastenkombination ist bereits belegt.',
                    'This shortcut is already assigned.',
                  )
                : undefined
            }
          />
        </SettingRow>
      ))}
    </Card>
  );
}

export function SettingsAppearanceSection({
  onGlobalsChange,
}: {
  onGlobalsChange?: (value: Partial<DesignGlobals>) => void;
}) {
  const text = useText(),
    globals = useTheme();
  return (
    <Card title={text('Darstellung', 'Appearance')}>
      <SettingRow
        label={text('Sprache', 'Language')}
        hint={text(
          'Die Referenz wechselt die Sprache sofort.',
          'The reference applies language immediately.',
        )}
      >
        <Select
          label={text('Sprache', 'Language')}
          value={globals.locale}
          options={[
            { value: 'de', label: 'Deutsch' },
            { value: 'en', label: 'English' },
          ]}
          onChange={(locale) => onGlobalsChange?.({ locale: locale as Locale })}
        />
      </SettingRow>
      <SettingRow label={text('Modus', 'Mode')}>
        <SegmentedControl
          label={text('Darstellung', 'Appearance')}
          value={globals.theme}
          options={[
            { value: 'dark', label: text('Dunkel', 'Dark') },
            { value: 'light', label: text('Hell', 'Light') },
          ]}
          onChange={(theme) => onGlobalsChange?.({ theme: theme as Theme })}
        />
      </SettingRow>
      <SettingRow label={text('Akzent', 'Accent')}>
        <div
          className="settings-accent-swatches"
          role="radiogroup"
          aria-label={text('Akzent', 'Accent')}
        >
          {(['aqua', 'sky', 'violet', 'magenta'] as const).map((accent) => (
            <button
              key={accent}
              type="button"
              role="radio"
              aria-checked={globals.accent === accent}
              aria-label={accent}
              onClick={() => onGlobalsChange?.({ accent: accent as Accent })}
            >
              <i style={{ background: nativeTokens.accents[accent][globals.theme] }} />
            </button>
          ))}
        </div>
      </SettingRow>
    </Card>
  );
}

export function SettingsOverlaysSection(props: SettingsSectionProps) {
  const { v, set, text, toggle, select } = useFields(props);
  const check = (key: string, label: string) => (
    <Checkbox
      key={key}
      label={label}
      checked={Boolean(v[key])}
      onChange={(value) => set(key, value)}
    />
  );
  return (
    <Card title="Overlays">
      {toggle(
        'recordingOverlay',
        text('Aufnahme-Overlay', 'Recording overlay'),
        text(
          'Während der Aufnahme sichtbar, nie in der Datei.',
          'Visible while recording, never in the file.',
        ),
      )}
      {v.recordingOverlay && (
        <>
          {select(
            'recordingOverlayPreset',
            text('Inhalt des Aufnahme-Overlays', 'Recording overlay content'),
            ['Minimal', 'Custom'],
          )}
          <div className="settings-overlay-options">
            {check('overlayElapsed', text('Vergangene Zeit', 'Elapsed time'))}
            {check('overlaySize', text('Dateigröße', 'File size'))}
            {check('overlaySource', text('Quellenname', 'Source name'))}
          </div>
        </>
      )}
      {toggle('diagnosticsOverlay', text('Diagnose-Overlay', 'Diagnostics overlay'))}
      {v.diagnosticsOverlay && (
        <>
          {select(
            'diagnosticsOverlayPreset',
            text('Inhalt des Diagnose-Overlays', 'Diagnostics overlay content'),
            ['Health', 'Technical', 'Custom'],
          )}
          <div className="settings-overlay-options">
            {check('overlayHealth', 'health · pipeline status')}
            {check('overlayFps', 'fps · capture rate')}
            {check('overlayDrop', 'drop · dropped frames')}
            {check('overlayDrift', 'drift · A/V drift')}
            {check('overlayFileSize', 'size · file size')}
            {check(
              'overlayAudio',
              text('Stumme oder eingeschränkte Audioquellen', 'Muted or degraded audio sources'),
            )}
          </div>
        </>
      )}
      {toggle(
        'quickControls',
        text('Schnellsteuerung', 'Quick control pill'),
        text(
          'Pause, Stopp und Standbild während der Aufnahme',
          'Pause, stop and still frame while recording',
        ),
      )}
    </Card>
  );
}

export function SettingsUpdatesSection(props: SettingsSectionProps) {
  const { v, set, text, select, toggle } = useFields(props);
  const [checking, setChecking] = useState(false);
  const checkTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (checkTimer.current !== null) window.clearTimeout(checkTimer.current);
    },
    [],
  );
  return (
    <Card
      title={text('Updates', 'Updates')}
      subtitle={
        checking
          ? text('Wird geprüft…', 'Checking…')
          : v.updateState === 'failed'
            ? text('Prüfung fehlgeschlagen', 'Check failed')
            : v.updateState === 'current'
              ? text('ExoSnap 0.11.0 ist aktuell', 'ExoSnap 0.11.0 is up to date')
              : undefined
      }
    >
      {select('updateChannel', text('Update-Kanal', 'Update channel'), ['Stable', 'Preview'])}
      {toggle('updates', text('Beim Start nach Updates suchen', 'Check for updates at startup'))}
      {v.updateManaged && (
        <p className="exo-muted">
          {text(
            'Installierte Paketmanager-Version. Aktualisiere über den Paketmanager.',
            'Package-managed installation. Update through your package manager.',
          )}
        </p>
      )}
      {v.updateState === 'failed' && (
        <Notice
          tone="warning"
          title={text('Update-Dienst nicht erreichbar', 'Update service unavailable')}
        >
          {text(
            'Synthetischer Netzwerkfehler. Erneut versuchen setzt das Beispiel zurück.',
            'Synthetic network failure. Retry resets this fixture.',
          )}
        </Notice>
      )}
      <div className="settings-output-tools">
        <Badge tone="success">v0.11.0</Badge>
        <span className="exo-spacer" />
        <Button
          disabled={checking || props.controlsLocked}
          onClick={() => {
            if (checkTimer.current !== null || props.controlsLocked) return;
            setChecking(true);
            checkTimer.current = window.setTimeout(() => {
              checkTimer.current = null;
              setChecking(false);
              set('updateState', 'current');
            }, 500);
          }}
        >
          {checking
            ? text('Wird geprüft…', 'Checking…')
            : v.updateState === 'failed'
              ? text('Erneut versuchen', 'Retry')
              : text('Nach Updates suchen', 'Check for updates')}
        </Button>
      </div>
    </Card>
  );
}

export function SettingsDeveloperSection(
  props: SettingsSectionProps & { onOpenDiagnostics?: () => void },
) {
  const { text, select } = useFields(props);
  return (
    <Card title={text('Support & Diagnose', 'Support & diagnostics')}>
      {select(
        'adminPolicy',
        text(
          'Administratorrechte für ausführliche Diagnose',
          'Administrator rights for in-depth diagnostics',
        ),
        ['Without administrator rights', 'Ask when enabled'],
      )}
      {select('logLevel', text('Protokollstufe', 'Log level'), [
        'Off',
        'Error',
        'Warning',
        'Info',
        'Debug',
      ])}
      {select(
        'crashPolicy',
        text('Absturzbericht-Richtlinie', 'Crash report policy'),
        ['Ask every time', 'Always send', 'Never send'],
        text('Nur mit deiner Zustimmung gesendet', 'Sent only with your consent'),
      )}
      <SettingRow label={text('Diagnose', 'Diagnostics')}>
        <Button onClick={props.onOpenDiagnostics}>
          {text('Diagnose öffnen', 'Open Diagnostics')}
        </Button>
      </SettingRow>
      <SettingsStorageSection />
    </Card>
  );
}

export function SettingsStorageSection({ onClear }: { onClear?: () => void }) {
  const text = useText();
  const [cleared, setCleared] = useState(false);
  return (
    <SettingRow
      label={text('Editor-Vorschauen', 'Editor previews')}
      hint={
        cleared
          ? text(
              'Vorschau-Cache geleert. Sichtbare Vorschauen werden bei Bedarf neu erzeugt.',
              'Preview cache cleared. Visible previews regenerate as needed.',
            )
          : text(
              'Zwischengespeicherte Miniaturen und Wellenformen. Quellaufnahmen bleiben erhalten.',
              'Cached thumbnails and waveforms. Source recordings are kept.',
            )
      }
    >
      <Button
        onClick={() => {
          onClear?.();
          setCleared(true);
        }}
      >
        {text('Vorschau-Cache leeren', 'Clear preview cache')}
      </Button>
    </SettingRow>
  );
}

export { VisualSettingsForm } from '../../components/VisualSettingsForm';
