import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Recorder } from '../src/windows/Recorder';
import { ThemeProvider } from '../src/tokens/theme';
import { createAudioRoutingState, type AudioRoutingState } from '../src/mocks/audioRouting';
import { createRecorder } from '../src/mocks/recorder';

function openAudio() {
  fireEvent.contextMenu(screen.getByRole('checkbox', { name: 'System audio' }));
  return screen.getByRole('dialog', { name: 'Audio routing' });
}

describe('Recorder audio routing ownership', () => {
  it('retains track edits after Apply closes the popup and a later open remounts it', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <Recorder />
      </ThemeProvider>,
    );
    const dialog = openAudio();
    await user.click(within(dialog).getByRole('button', { name: 'Track' }));
    expect(within(dialog).getByRole('region', { name: 'Track 2: Audio 2' })).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Apply' }));
    expect(screen.queryByRole('dialog', { name: 'Audio routing' })).not.toBeInTheDocument();
    const reopened = openAudio();
    expect(within(reopened).getByRole('region', { name: 'Track 2: Audio 2' })).toBeInTheDocument();
  });

  it('edits the caller-owned graph instead of a second private copy', async () => {
    const user = userEvent.setup();
    const initial = createAudioRoutingState();
    initial.tracks[0].name = 'Shared profile audio';
    const onChange = vi.fn();
    function ControlledRecorder() {
      const [routing, setRouting] = useState(initial);
      return (
        <Recorder
          audioRouting={routing}
          onAudioRoutingChange={(next: AudioRoutingState) => {
            onChange(next);
            setRouting(next);
          }}
        />
      );
    }
    render(
      <ThemeProvider locale="en">
        <ControlledRecorder />
      </ThemeProvider>,
    );
    const dialog = openAudio();
    expect(
      within(dialog).getByRole('region', { name: 'Track 1: Shared profile audio' }),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Track' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].tracks).toHaveLength(2);
    expect(initial.tracks).toHaveLength(1);
    await user.click(within(dialog).getByRole('button', { name: 'Apply' }));
    const reopened = openAudio();
    expect(
      within(reopened).getByRole('region', { name: 'Track 1: Shared profile audio' }),
    ).toBeInTheDocument();
    expect(within(reopened).getByRole('region', { name: 'Track 2: Audio 2' })).toBeInTheDocument();
  });

  it('presents the supplied active recording plan read-only and rejects track mutations', () => {
    const routing = createAudioRoutingState();
    routing.tracks[0].name = 'Captured plan';
    const onChange = vi.fn();
    render(
      <ThemeProvider locale="en">
        <Recorder
          state={createRecorder('recording')}
          audioRouting={routing}
          onAudioRoutingChange={onChange}
        />
      </ThemeProvider>,
    );
    const dialog = openAudio();
    expect(within(dialog).getByText('Active recording plan')).toBeInTheDocument();
    const add = within(dialog).getByRole('button', { name: 'Track' });
    expect(add).toBeDisabled();
    fireEvent.click(add);
    fireEvent.keyDown(within(dialog).getByRole('region', { name: 'Track 1: Captured plan' }), {
      key: 'ArrowDown',
      altKey: true,
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(routing.tracks).toHaveLength(1);
  });
});
