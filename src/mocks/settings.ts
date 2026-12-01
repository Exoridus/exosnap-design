import { createAudioRoutingState, type AudioRoutingState } from './audioRouting';

/** Session-only settings simulation. Design experiments have separate persistence. */
export interface SettingsState {
  values: Record<string, string | number | boolean>;
  tracks: string[];
  trackSources: Record<string, string>;
  audioRouting: AudioRoutingState;
  presets: Record<string, Record<string, string | number | boolean>>;
  presetRouting: Record<string, AudioRoutingState>;
}

/** App appearance and preview preferences remain separate from the captured recording config. */
export const runtimeSettings = new Set([
  'expert',
  'presence',
  'tray',
  'notifications',
  'hideWindow',
  'recordingOverlay',
  'overlayElapsed',
  'overlaySize',
  'overlaySource',
  'diagnosticsOverlay',
  'overlayHealth',
  'overlayFps',
  'overlayDrop',
  'overlayDrift',
  'overlayFileSize',
  'overlayAudio',
  'quickControls',
  'previewFrameRate',
  'logLevel',
  'crashPolicy',
  'adminPolicy',
  'updates',
  'updateChannel',
  // Session/distribution facts stay independent of recording configuration.
  'updateState',
  'updateManaged',
  'recordingOverlayPreset',
  'diagnosticsOverlayPreset',
  'recordingOverlayCustom',
  'diagnosticsOverlayCustom',
  'start',
  'pause',
  'stop',
  'captureFrame',
  'addMarker',
  'splitRecording',
]);

export const builtinSettingsPresetNames = [
  'Default',
  'Quality',
  'Compact',
  'Performance',
  'Compatibility',
] as const;
export type BuiltinSettingsPresetName = (typeof builtinSettingsPresetNames)[number];
/** codec_types.h: the named quality ladder and canonical CQ are one setting. */
export const canonicalQualityValues = {
  Ultra: 16,
  High: 19,
  Balanced: 24,
  Low: 30,
  Draft: 35,
} as const;

function nearestQuality(cq: number) {
  return (Object.keys(canonicalQualityValues) as (keyof typeof canonicalQualityValues)[]).reduce(
    (best, candidate) =>
      Math.abs(canonicalQualityValues[candidate] - cq) < Math.abs(canonicalQualityValues[best] - cq)
        ? candidate
        : best,
  );
}

/** Static output reconciliation shared by edits and built-in preset application. */
export function normalizeSettingsValues(input: SettingsState['values']): SettingsState['values'] {
  const values = { ...input };
  if (values.container === 'MP4') {
    if (!['H.264', 'HEVC'].includes(String(values.videoCodec))) values.videoCodec = 'H.264';
    values.audioCodec = 'AAC';
    values.timing = 'Constant';
  } else if (values.container === 'WebM') {
    values.videoCodec = 'AV1';
    values.audioCodec = 'Opus';
  }
  if (values.videoCodec === 'H.264') values.bitDepth = '8-bit';
  if (values.videoCodec === 'AV1' || values.bitDepth === '10-bit') values.chroma = '4:2:0';
  if (values.audioCodec === 'Opus') values.sampleRate = '48 kHz';
  const audioDepths =
    values.audioCodec === 'PCM'
      ? ['16-bit', '24-bit', '32-bit']
      : values.audioCodec === 'FLAC'
        ? ['16-bit', '24-bit']
        : ['16-bit'];
  if (!audioDepths.includes(String(values.audioBitDepth))) values.audioBitDepth = '16-bit';
  if (values.audioCodec !== 'PCM' || values.audioBitDepth !== '32-bit') values.pcmFloat = false;
  if (['Opus', 'AAC'].includes(String(values.audioCodec)) && Number(values.bitrate) > 0) {
    const [min, max] = values.audioCodec === 'AAC' ? [64, 320] : [32, 510];
    values.bitrate = Math.max(min, Math.min(max, Number(values.bitrate)));
  }
  return values;
}

/** Built-ins follow RecordingPreset.cpp; app preferences and environment facts are retained. */
export function createBuiltinPresetValues(
  name: BuiltinSettingsPresetName,
  currentValues?: SettingsState['values'],
): SettingsState['values'] {
  const values = createSettingsState().values;
  values.preset = name;
  if (name === 'Quality') {
    values.quality = 'Ultra';
    values.cq = canonicalQualityValues.Ultra;
  }
  if (name === 'Compact') {
    values.quality = 'Low';
    values.cq = canonicalQualityValues.Low;
    values.nvencPreset = 'P6';
  }
  if (name === 'Performance') values.nvencPreset = 'P2';
  if (name === 'Compatibility') {
    values.container = 'MP4';
    values.videoCodec = 'H.264';
    values.audioCodec = 'AAC';
  }
  if (currentValues) {
    for (const key of [
      ...runtimeSettings,
      'bitDepth',
      'hdr',
      'hdrDisplayPresent',
      'maxFrameRate',
    ]) {
      if (Object.hasOwn(currentValues, key)) values[key] = currentValues[key];
    }
  }
  return normalizeSettingsValues(values);
}

export function setSettingsValue(
  state: SettingsState,
  key: string,
  value: string | number | boolean,
): SettingsState {
  if (typeof value === 'number' && !Number.isFinite(value)) return state;
  if (key === 'container' && !['MKV', 'MP4', 'WebM'].includes(String(value))) return state;
  if (
    key === 'videoCodec' &&
    (!['AV1', 'H.264', 'HEVC'].includes(String(value)) ||
      (state.values.container === 'MP4' && value === 'AV1') ||
      (state.values.container === 'WebM' && value !== 'AV1'))
  )
    return state;
  if (
    key === 'audioCodec' &&
    (!['Opus', 'AAC', 'FLAC', 'PCM'].includes(String(value)) ||
      (state.values.container === 'MP4' && value !== 'AAC') ||
      (state.values.container === 'WebM' && value !== 'Opus'))
  )
    return state;
  const values = { ...state.values, [key]: value };
  if (key === 'quality') {
    if (!Object.hasOwn(canonicalQualityValues, String(value))) return state;
    values.cq = canonicalQualityValues[value as keyof typeof canonicalQualityValues];
  }
  if (key === 'cq') {
    values.cq = Math.max(1, Math.min(51, Math.round(Number(value))));
    values.quality = nearestQuality(Number(values.cq));
  }
  if (key === 'lookaheadDepth')
    values.lookaheadDepth = Math.max(1, Math.min(16, Math.round(Number(value))));
  if (key === 'splitTime' && value) values.splitMode = 'Every 30 minutes';
  const recordingElements = {
    overlayElapsed: 'elapsed',
    overlaySize: 'size',
    overlaySource: 'source',
  };
  const diagnosticElements = {
    overlayHealth: 'health',
    overlayFps: 'fps',
    overlayDrop: 'drop',
    overlayDrift: 'drift',
    overlayFileSize: 'size',
    overlayAudio: 'muted',
  };
  const resolveOverlay = (
    preset: string,
    custom: string,
    elements: Record<string, string>,
    tokens: string,
  ) => {
    const chosen =
      String(values[preset]) === 'Custom' ? String(values[custom]).split(',') : tokens.split(',');
    for (const [field, token] of Object.entries(elements)) values[field] = chosen.includes(token);
  };
  if (key in recordingElements) {
    values.recordingOverlayPreset = 'Custom';
    values.recordingOverlayCustom = Object.entries(recordingElements)
      .filter(([field]) => values[field])
      .map(([, token]) => token)
      .join(',');
  } else if (key === 'recordingOverlayPreset')
    resolveOverlay(
      'recordingOverlayPreset',
      'recordingOverlayCustom',
      recordingElements,
      'elapsed',
    );
  if (key in diagnosticElements) {
    values.diagnosticsOverlayPreset = 'Custom';
    values.diagnosticsOverlayCustom = Object.entries(diagnosticElements)
      .filter(([field]) => values[field])
      .map(([, token]) => token)
      .join(',');
  } else if (key === 'diagnosticsOverlayPreset')
    resolveOverlay(
      'diagnosticsOverlayPreset',
      'diagnosticsOverlayCustom',
      diagnosticElements,
      value === 'Technical' ? 'health,fps,drop,drift,size,muted' : 'health,drop,muted',
    );
  return { ...state, values: normalizeSettingsValues(values) };
}
export function createSettingsState(scenario = 'settings-standard'): SettingsState {
  return {
    values: {
      preset: 'Default',
      container: 'MKV',
      videoCodec: 'AV1',
      audioCodec: 'Opus',
      quality: 'High',
      framerate: '60 fps',
      timing: 'Constant',
      gpu: 'GPU 0 · Hardware',
      cursor: true,
      bitrate: 160,
      channels: 'Stereo',
      limiter: true,
      output: 'C:\\Videos\\ExoSnap',
      pattern: '{datetime}_{app}_{title}',
      webcam: scenario.includes('webcam') && scenario.includes('expanded'),
      webcamDevice: 'Integrated Camera',
      gamepad: false,
      keys: false,
      presence: true,
      tray: false,
      updates: false,
      prerelease: false,
      expert: scenario.toLowerCase().includes('expert'),
      legacyMicrophone: scenario.includes('microphone'),
      groupsExpanded: scenario.includes('expanded'),
      bitDepth: '8-bit',
      chroma: '4:2:0',
      colourRange: 'Limited',
      hdr: 'Tone-map to SDR',
      // Cached synthetic capability facts, separate from any claim about the host.
      hdrDisplayPresent: scenario.includes('hdr'),
      maxFrameRate: 240,
      nvencPreset: 'P4',
      bFrames: 0,
      bRef: 'Off',
      lookahead: 'Auto',
      lookaheadDepth: 16,
      spatialAq: false,
      temporalAq: false,
      multipass: 'Single pass',
      rateControl: 'CQ',
      videoBitrate: 20000,
      pacing: 'Smooth',
      keyframe: '2 seconds',
      sampleRate: '48 kHz',
      audioBitDepth: '16-bit',
      flacCompression: 5,
      limiterCeiling: 0,
      pcmFloat: false,
      opusFrame: '20 ms',
      opusComplexity: 10,
      clockSlaving: true,
      microphoneDevice: 'Default microphone',
      microphoneChannels: 'Auto',
      microphoneGain: 0,
      micHpf: false,
      micCutoff: 80,
      micGate: false,
      micThreshold: -45,
      micAgc: false,
      micTarget: -18,
      micNoise: false,
      resolution: 'Native',
      outputWidth: 0,
      outputHeight: 0,
      splitTime: false,
      splitInterval: 30,
      splitMode: 'Every 30 minutes',
      splitSize: false,
      segmentSize: 2048,
      previewFrameRate: '60 fps',
      notifications: true,
      hideWindow: false,
      recordingOverlay: true,
      recordingOverlayPreset: 'Minimal',
      recordingOverlayCustom: 'elapsed',
      overlayElapsed: true,
      overlaySize: false,
      overlaySource: false,
      diagnosticsOverlay: false,
      diagnosticsOverlayPreset: 'Health',
      diagnosticsOverlayCustom: 'drop,drift,muted',
      overlayHealth: true,
      overlayFps: false,
      overlayDrop: true,
      overlayDrift: false,
      overlayFileSize: false,
      overlayAudio: true,
      quickControls: false,
      webcamFormat: '1280 × 720 · 30 fps',
      webcamMirror: false,
      webcamOpacity: 100,
      chromaKey: false,
      keyColour: '#00ff00',
      tolerance: 40,
      softness: 15,
      spill: 30,
      cameraBrightness: 0,
      cameraContrast: 50,
      cameraExposure: -5,
      cameraAuto: true,
      adminPolicy: 'Without administrator rights',
      logLevel: 'Info',
      crashPolicy: 'Ask every time',
      // SettingsAdapter keeps update status separate from distribution ownership.
      updateState: scenario.includes('update-failed') ? 'failed' : 'unchecked',
      updateManaged: scenario.includes('update-managed'),
      cq: canonicalQualityValues.High,
      startup: false,
      pause: 'Alt+Shift+P',
      start: 'Alt+Shift+R',
      // Retained only for old fixture documents; native uses the single Start/Stop action.
      stop: '',
      captureFrame: 'Alt+Shift+S',
      addMarker: 'Alt+Shift+M',
      splitRecording: 'Alt+Shift+C',
      updateChannel: 'Stable',
    },
    audioRouting: createAudioRoutingState(),
    presets: {},
    presetRouting: {},
    tracks: ['Audio 1'],
    trackSources: { 'Audio 1': 'System' },
  };
}
