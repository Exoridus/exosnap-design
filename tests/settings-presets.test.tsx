import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SettingsPresetControls } from '../src/windows/settings/SettingsPresets';
import { createSettingsState, type SettingsState } from '../src/mocks/settings';
import { createAudioSource } from '../src/mocks/audioRouting';
import { ThemeProvider } from '../src/tokens/theme';
import { parseFixturePreset, serializeFixturePreset } from '../src/windows/settings/presetCodec';

function Fixture({ initial }: { initial: SettingsState }) {
  const [state, setState] = useState(initial);
  return (
    <ThemeProvider locale="en">
      <SettingsPresetControls state={state} onStateChange={setState} onNotice={() => {}} />
      <output aria-label="Settings snapshot">{JSON.stringify(state)}</output>
    </ThemeProvider>
  );
}

describe('preset preservation', () => {
  it('offers released built-ins and applies their recording profiles', async () => {
    const user = userEvent.setup();
    render(<Fixture initial={createSettingsState()} />);
    const presets = screen.getByRole('combobox', { name: 'Preset' });
    expect(
      within(presets)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Default', 'Quality', 'Compact', 'Performance', 'Compatibility']);
    await user.selectOptions(presets, 'Compatibility');
    let selected = JSON.parse(screen.getByLabelText('Settings snapshot').textContent!);
    expect(selected.values).toMatchObject({
      preset: 'Compatibility',
      container: 'MP4',
      videoCodec: 'H.264',
      audioCodec: 'AAC',
    });
    await user.selectOptions(presets, 'Compact');
    selected = JSON.parse(screen.getByLabelText('Settings snapshot').textContent!);
    expect(selected.values).toMatchObject({
      preset: 'Compact',
      quality: 'Low',
      cq: 30,
      nvencPreset: 'P6',
    });
  });

  it('rejects a long name before it can truncate onto an existing preset', async () => {
    const user = userEvent.setup();
    const state = createSettingsState();
    const existing = 'A'.repeat(80);
    state.presets[existing] = { ...state.values, preset: existing, output: 'D:\\Saved' };
    render(<Fixture initial={state} />);
    await user.click(screen.getByRole('button', { name: 'Save a copy…' }));
    const dialog = screen.getByRole('dialog', { name: 'Save preset' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Preset name' }), `${existing}B`);
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(
      JSON.parse(screen.getByLabelText('Settings snapshot').textContent!).presets[existing].output,
    ).toBe('D:\\Saved');
  });

  it('resets built-in recording values and audio routing together', async () => {
    const user = userEvent.setup();
    const state = createSettingsState();
    state.values.output = 'D:\\Changed';
    state.audioRouting.sources.push(createAudioSource('microphone', 'mic-1'));
    state.audioRouting.tracks[0].routes.push({
      id: 'route-2',
      sourceId: 'mic-1',
      gain: -7,
      muted: true,
    });
    state.audioRouting.sources[0].highPass = true;
    state.audioRouting.monitorTrackIds = ['audio-1'];
    render(<Fixture initial={state} />);
    await user.click(screen.getByRole('button', { name: 'Preset actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Reset changes' }));
    const restored = JSON.parse(screen.getByLabelText('Settings snapshot').textContent!);
    expect(restored.values.output).toBe(createSettingsState().values.output);
    expect(restored.audioRouting).toEqual(createSettingsState().audioRouting);
  });
});

describe('portable fixture presets', () => {
  it('round-trips source DSP, route gain, tracks and explicit playback selection', () => {
    const state = createSettingsState();
    state.values.preset = 'Two microphones';
    const microphone = createAudioSource('microphone', 'mic-1');
    microphone.highPass = true;
    microphone.cutoff = 150;
    microphone.muted = true;
    state.audioRouting.sources.push(microphone);
    state.audioRouting.tracks.push({
      id: 'audio-2',
      name: 'Voice',
      enabled: true,
      routes: [{ id: 'voice', sourceId: 'mic-1', gain: -9, muted: false }],
    });
    state.audioRouting.monitorTrackIds = ['audio-2'];
    const imported = parseFixturePreset(serializeFixturePreset(state), ['Default']);
    expect(imported.values).toEqual(state.values);
    expect(imported.audioRouting).toEqual(state.audioRouting);
    imported.audioRouting.sources[1].gain = 24;
    expect(microphone.gain).toBe(0);
  });

  it.each([' Default ', 'default', ' SAVED '])(
    'rejects normalized colliding import name %s',
    (name) => {
      const state = createSettingsState();
      state.values.preset = name;
      expect(() => parseFixturePreset(serializeFixturePreset(state), ['Default', 'Saved'])).toThrow(
        /already|duplicate/i,
      );
    },
  );

  it.each(['dangling-route', 'duplicate-id', 'unsafe-gain', 'invalid-monitor', 'unknown-kind'])(
    'rejects malformed audio graph %s before import',
    (kind) => {
      const raw = JSON.parse(
        serializeFixturePreset({
          ...createSettingsState(),
          values: { ...createSettingsState().values, preset: 'Imported' },
        }),
      );
      if (kind === 'dangling-route') raw.audioRouting.tracks[0].routes[0].sourceId = 'missing';
      if (kind === 'duplicate-id') raw.audioRouting.sources.push(raw.audioRouting.sources[0]);
      if (kind === 'unsafe-gain') raw.audioRouting.sources[0].gain = { value: 1 };
      if (kind === 'invalid-monitor') raw.audioRouting.monitorTrackIds = ['missing'];
      if (kind === 'unknown-kind') raw.audioRouting.sources[0].kind = 'unrecognized';
      expect(() => parseFixturePreset(JSON.stringify(raw), [])).toThrow(/audio/i);
    },
  );

  it('loads older values-only fixture presets with a fresh default audio graph', () => {
    const preset = parseFixturePreset(
      JSON.stringify({
        format: 'exosnap.settings-fixture',
        version: 1,
        name: 'Legacy',
        values: { output: 'D:\\Legacy' },
      }),
      [],
    );
    expect(preset.values.output).toBe('D:\\Legacy');
    expect(preset.audioRouting).toEqual(createSettingsState().audioRouting);
  });
});
