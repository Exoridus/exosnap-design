/** Session-only settings simulation. Design experiments have separate persistence. */
export interface SettingsState {
  values: Record<string, string | number | boolean>;
  tracks: string[];
  trackSources: Record<string, string>;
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
      webcam: false,
      webcamDevice: 'Integrated Camera',
      gamepad: false,
      keys: false,
      presence: true,
      tray: true,
      updates: true,
      prerelease: false,
      expert: scenario.includes('expert'),
      cq: 28,
      startup: false,
      pause: 'F8',
      start: 'F9',
      stop: 'F10',
      updateChannel: 'Stable',
    },
    tracks: ['Audio 1'],
    trackSources: { 'Audio 1': 'System' },
  };
}
