import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Recorder } from '../src/windows/Recorder';
import { ThemeProvider } from '../src/tokens/theme';

describe('native completed recording review', () => {
  it('offers playable and seekable inline review and retains the open-editor action', async () => {
    const user = userEvent.setup();
    let opened = 0;
    render(
      <ThemeProvider locale="en">
        <Recorder
          scenario="completed"
          onEdit={() => {
            opened += 1;
          }}
        />
      </ThemeProvider>,
    );
    const seek = screen.getByRole('slider', { name: 'Seek recording' });
    fireEvent.change(seek, { target: { value: '24000' } });
    expect(seek).toHaveValue('24000');
    await user.click(screen.getByRole('button', { name: 'Play recording' }));
    expect(screen.getByRole('button', { name: 'Pause playback' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Open in editor' }));
    expect(opened).toBe(1);
  });

  it('closes review back to the capture preview and can record again', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <Recorder scenario="completed" />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Close recording review' }));
    expect(screen.queryByRole('slider', { name: 'Seek recording' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Record' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeVisible();
  });
});
