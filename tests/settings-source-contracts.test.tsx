import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '../src/tokens/theme';
import { createSettingsState, setSettingsValue } from '../src/mocks/settings';
import {
  SettingsAdvancedAudio,
  SettingsAdvancedFormat,
  SettingsAdvancedQuality,
  SettingsDeveloperSection,
  SettingsHotkeysSection,
  SettingsPresenceSection,
} from '../src/windows/settings/SettingsSections';

describe('released Settings source defaults and capability choices', () => {
  it('starts from the shipped recording, app, webcam, and hotkey defaults', () => {
    expect(createSettingsState().values).toMatchObject({
      quality: 'High',
      cq: 19,
      nvencPreset: 'P4',
      bFrames: 0,
      bRef: 'Off',
      lookahead: 'Auto',
      lookaheadDepth: 16,
      multipass: 'Single pass',
      hdr: 'Tone-map to SDR',
      pacing: 'Smooth',
      limiterCeiling: 0,
      microphoneChannels: 'Auto',
      segmentSize: 2048,
      previewFrameRate: '60 fps',
      tray: false,
      hideWindow: false,
      quickControls: false,
      updates: false,
      webcamMirror: false,
      tolerance: 40,
      softness: 15,
      spill: 30,
      overlayElapsed: true,
      overlaySize: false,
      overlayFps: false,
      overlayDrop: true,
      overlayDrift: false,
      overlayFileSize: false,
      overlayHealth: true,
      overlayAudio: true,
      start: 'Alt+Shift+R',
      pause: 'Alt+Shift+P',
      captureFrame: 'Alt+Shift+S',
      addMarker: 'Alt+Shift+M',
      splitRecording: 'Alt+Shift+C',
    });
  });

  it('keeps the named quality tier and canonical CQ as the same setting', () => {
    let state = setSettingsValue(createSettingsState(), 'quality', 'Ultra');
    expect(state.values.cq).toBe(16);
    state = setSettingsValue(state, 'cq', 30);
    expect(state.values.quality).toBe('Low');
    state = setSettingsValue(state, 'cq', 27);
    expect(state.values.quality).toBe('Balanced');
  });

  it('reconciles MP4 and WebM codecs and the audio format on a container change', () => {
    const mp4 = setSettingsValue(createSettingsState(), 'container', 'MP4');
    expect(mp4.values).toMatchObject({
      container: 'MP4',
      videoCodec: 'H.264',
      audioCodec: 'AAC',
      timing: 'Constant',
    });
    const hevc = setSettingsValue(mp4, 'videoCodec', 'HEVC');
    expect(hevc.values.videoCodec).toBe('HEVC');
    expect(setSettingsValue(hevc, 'audioCodec', 'Opus')).toBe(hevc);
    const webm = setSettingsValue(hevc, 'container', 'WebM');
    expect(webm.values).toMatchObject({
      container: 'WebM',
      videoCodec: 'AV1',
      audioCodec: 'Opus',
      sampleRate: '48 kHz',
    });
  });

  it('removes PCM-only depth and float selection when moving to FLAC, then restores Opus sample rate', () => {
    let state = setSettingsValue(createSettingsState(), 'audioCodec', 'PCM');
    state = setSettingsValue(state, 'audioBitDepth', '32-bit');
    state = setSettingsValue(state, 'pcmFloat', true);
    state = setSettingsValue(state, 'sampleRate', '96 kHz');
    state = setSettingsValue(state, 'audioCodec', 'FLAC');
    expect(state.values).toMatchObject({
      audioBitDepth: '16-bit',
      pcmFloat: false,
      sampleRate: '96 kHz',
    });
    state = setSettingsValue(state, 'audioCodec', 'Opus');
    expect(state.values.sampleRate).toBe('48 kHz');
  });

  it('offers released pacing, keyframe, and Opus choices without unreleased values', () => {
    const values = createSettingsState('settings-expert').values;
    render(
      <ThemeProvider locale="en">
        <SettingsAdvancedQuality values={values} onValueChange={vi.fn()} />
        <SettingsAdvancedAudio values={values} onValueChange={vi.fn()} />
      </ThemeProvider>,
    );
    const options = (name: string) =>
      within(screen.getByRole('combobox', { name }))
        .getAllByRole('option')
        .map((option) => option.textContent);
    expect(options('Frame pacing')).toEqual(['Smooth', 'Newest']);
    expect(options('Keyframe interval')).toEqual(['2 seconds', '1 second', '0.5 seconds']);
    expect(options('Opus frame duration')).toEqual(['20 ms', '10 ms', '5 ms', '2.5 ms']);
  });

  it('shows HDR for a standard HDR display fixture and disables native HDR10 for H.264', () => {
    const values = {
      ...createSettingsState().values,
      hdrDisplayPresent: true,
      videoCodec: 'H.264',
    };
    render(
      <ThemeProvider locale="en">
        <SettingsAdvancedFormat values={values} onValueChange={vi.fn()} />
      </ThemeProvider>,
    );
    const hdr = screen.getByRole('combobox', { name: 'HDR handling' });
    expect(hdr).toHaveValue('Tone-map to SDR');
    expect(within(hdr).queryByRole('option', { name: 'Auto' })).not.toBeInTheDocument();
    expect(within(hdr).getByRole('option', { name: 'Record native HDR10' })).toBeDisabled();
  });

  it('keeps conflicting 4:4:4 visible but disabled at 10-bit, hides B-reference when no B-frames are used, and bounds lookahead to 16', () => {
    const values = {
      ...createSettingsState('settings-expert').values,
      videoCodec: 'HEVC',
      bitDepth: '10-bit',
      lookahead: 'On',
    };
    render(
      <ThemeProvider locale="en">
        <SettingsAdvancedFormat values={values} onValueChange={vi.fn()} />
      </ThemeProvider>,
    );
    const chroma = screen.getByRole('combobox', { name: 'Chroma subsampling' });
    expect(within(chroma).getByRole('option', { name: '4:4:4' })).toBeDisabled();
    expect(
      screen.queryByRole('combobox', { name: 'B-frame reference mode' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Lookahead depth' })).toHaveAttribute(
      'aria-valuemin',
      '1',
    );
    expect(screen.getByRole('spinbutton', { name: 'Lookahead depth' })).toHaveAttribute(
      'aria-valuemax',
      '16',
    );
  });

  it('exposes native preview/log/crash choices and all five hotkey actions', () => {
    const values = createSettingsState().values;
    render(
      <ThemeProvider locale="en">
        <SettingsPresenceSection values={values} onValueChange={vi.fn()} />
        <SettingsDeveloperSection values={values} onValueChange={vi.fn()} />
        <SettingsHotkeysSection values={values} onValueChange={vi.fn()} />
      </ThemeProvider>,
    );
    const options = (name: string) =>
      within(screen.getByRole('combobox', { name }))
        .getAllByRole('option')
        .map((option) => option.textContent);
    expect(options('Preview frame rate')).toEqual(['Off', '15 fps', '30 fps', '60 fps', '120 fps']);
    expect(options('Log level')).toEqual(['Off', 'Error', 'Warning', 'Info', 'Debug']);
    expect(options('Crash report policy')).toEqual(['Ask every time', 'Always send', 'Never send']);
    expect(screen.getAllByRole('textbox')).toHaveLength(5);
    expect(screen.getByRole('textbox', { name: 'Start shortcut' })).toHaveTextContent('AltShiftR');
    expect(screen.getByRole('textbox', { name: 'Pause shortcut' })).toHaveTextContent('AltShiftP');
  });
});
