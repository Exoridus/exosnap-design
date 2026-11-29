import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Settings } from '../src/windows/Settings';
import { ThemeProvider } from '../src/tokens/theme';

const settings = (scenario = 'settings-standard') =>
  render(
    <ThemeProvider locale="en">
      <Settings scenario={scenario} />
    </ThemeProvider>,
  );

describe('released native settings contracts', () => {
  it('captures a shortcut chord, rejects conflicts and clears it without trapping Tab', async () => {
    const user = userEvent.setup();
    settings();
    const start = screen.getByRole('textbox', { name: 'Start shortcut' });
    await user.click(start);
    await user.keyboard('{Control>}r{/Control}');
    expect(start).toHaveTextContent('Ctrl');
    expect(start).toHaveTextContent('R');
    const pause = screen.getByRole('textbox', { name: 'Pause shortcut' });
    await user.click(pause);
    await user.keyboard('{Control>}r{/Control}');
    expect(pause).toHaveAttribute('aria-invalid', 'true');
    await user.click(screen.getByRole('button', { name: 'Discard this combination' }));
    expect(pause).toHaveTextContent('AltShiftP');
    expect(pause).toHaveAttribute('aria-invalid', 'false');
    await user.click(screen.getByRole('button', { name: 'Clear Pause shortcut' }));
    await user.tab();
    expect(pause).not.toHaveFocus();
  });
  it('keeps the active recording read-only while editing a separate next-recording configuration', async () => {
    const user = userEvent.setup();
    const { createSettingsState } = await import('../src/mocks/settings');
    render(
      <ThemeProvider locale="en">
        <Settings activeState={createSettingsState()} />
      </ThemeProvider>,
    );
    const container = screen.getByRole('combobox', { name: 'Container' });
    expect(container).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Save a copy…' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit next recording' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Container' }), 'MP4');
    await user.click(screen.getByRole('button', { name: 'Show active recording' }));
    expect(screen.getByRole('combobox', { name: 'Container' })).toHaveValue('MKV');
    expect(screen.getByRole('combobox', { name: 'Container' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Edit next recording' }));
    expect(screen.getByRole('combobox', { name: 'Container' })).toHaveValue('MP4');
  });

  it('separates source settings from per-track assignment and keeps shared source edits', async () => {
    const user = userEvent.setup();
    settings();
    await user.click(screen.getByRole('button', { name: 'Track' }));
    await user.click(screen.getByRole('button', { name: 'Source · Choose sources for Audio 2' }));
    const chooser = screen.getByRole('dialog', { name: 'Add source to Audio 2' });
    await user.click(within(chooser).getByRole('checkbox', { name: 'Assign System to Audio 2' }));
    await user.click(within(chooser).getByRole('button', { name: 'Close' }));
    expect(
      screen.getByRole('button', { name: 'System · Gain and assignment for System on Audio 2' }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'System · Gain and assignment for System on Audio 1' }),
    );
    await user.click(screen.getByRole('button', { name: 'Device and DSP settings' }));
    await user.click(screen.getByRole('checkbox', { name: 'Mute source on all tracks' }));
    expect(screen.getByRole('dialog', { name: 'System · Device and DSP' })).toHaveTextContent(
      'every assigned track',
    );
  });

  it('initializes native expert webcam and microphone states with conditional controls', async () => {
    const user = userEvent.setup();
    settings('profile-webcam-expert-expanded');
    expect(screen.getByRole('switch', { name: 'Expert mode' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Chroma key' })).toBeVisible();
    await user.click(screen.getByRole('switch', { name: 'Chroma key' }));
    expect(screen.getByRole('slider', { name: 'Tolerance' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'Preview frame rate' })).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Hide ExoSnap from screen capture' })).toBeVisible();
  });

  it('keeps the native webcam preview frame and configuration visible when capture is excluded', () => {
    settings('settings-standard');
    expect(screen.getByRole('img', { name: 'Synthetic camera preview' })).toBeVisible();
    expect(screen.getByText('Webcam is not included in the recording')).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'Capture format' })).toBeEnabled();
    expect(screen.getByRole('switch', { name: 'Mirror image' })).toBeEnabled();
  });

  it('validates preset names and keeps output resolution and split settings reproducible', async () => {
    const user = userEvent.setup();
    settings('settings-expert');
    await user.click(screen.getByRole('button', { name: 'Save a copy…' }));
    const dialog = screen.getByRole('dialog', { name: 'Save preset' });
    const name = within(dialog).getByRole('textbox', { name: 'Preset name' });
    await user.clear(name);
    await user.type(name, 'Default');
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled();
    await user.clear(name);
    await user.type(name, 'Tutorial capture');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('combobox', { name: 'Preset' })).toHaveValue('Tutorial capture');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Output resolution' }), 'Custom');
    expect(screen.getByRole('spinbutton', { name: 'Output width' })).toBeVisible();
    await user.click(screen.getByRole('switch', { name: 'Split by size' }));
    expect(screen.getByRole('spinbutton', { name: 'Segment size' })).toBeVisible();
  });
  it('follows native quality visibility, numeric expert frame rate, and fixed encode device', async () => {
    const user = userEvent.setup();
    settings('settings-expert');
    expect(screen.queryByRole('combobox', { name: 'Quality' })).not.toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Frame rate' })).toHaveValue('60');
    expect(
      screen.getByRole('combobox', { name: 'Encoding on' }).querySelectorAll('option'),
    ).toHaveLength(1);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Audio codec' }), 'FLAC');
    expect(screen.queryByRole('spinbutton', { name: 'Audio bitrate' })).not.toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'FLAC compression' })).toBeVisible();
  });
  it('opens the audio source details in the expanded native profile fixture', () => {
    settings('profile-audio-expanded');
    expect(screen.getByRole('dialog', { name: 'System · Device and DSP' })).toBeVisible();
  });
});
