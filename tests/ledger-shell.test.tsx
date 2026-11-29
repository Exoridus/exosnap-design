import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppShell } from '../src/windows/AppShell';
import { ThemeProvider } from '../src/tokens/theme';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
function shell() {
  return (
    <ThemeProvider locale="en">
      <AppShell surface="diagnostics" scenario="diagnostics-ledger" />
    </ThemeProvider>
  );
}
const audioName = 'Warning. Audio device lost — recording continues';

describe('ledger actions in the application shell', () => {
  it('routes log evidence, seeks the existing Editor, and preserves settled history across navigation', async () => {
    const user = userEvent.setup();
    render(shell());
    expect(screen.getByRole('region', { name: 'Synthetic session ledger' })).toBeVisible();
    let audio = screen.getByRole('region', {
      name: 'Audio device lost — recording continues evidence',
    });
    await user.click(within(audio).getByRole('button', { name: 'Show in log' }));
    expect(screen.getByPlaceholderText('Search')).toHaveValue('rec.audio.degraded');
    expect(screen.getByPlaceholderText('Search')).toHaveFocus();
    expect(document.querySelectorAll('.log-line')).toHaveLength(1);
    expect(screen.getByRole('log')).toHaveTextContent('[fixture]');
    await user.click(screen.getByRole('button', { name: 'Overview' }));
    audio = screen.getByRole('region', {
      name: 'Audio device lost — recording continues evidence',
    });
    await user.click(within(audio).getByRole('button', { name: '00:03' }));
    expect(screen.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' })).toHaveValue('00:03.000');
    const nav = screen.getByRole('navigation', { name: 'Page navigation' });
    await user.click(within(nav).getByRole('button', { name: 'Diagnostics' }));
    await user.click(screen.getByRole('button', { name: 'Simulate condition settling' }));
    const header = screen.getByRole('button', { name: audioName });
    expect(header).toHaveAccessibleDescription(/last 0 s ago/);
    await user.click(within(nav).getByRole('button', { name: 'Record' }));
    await user.click(within(nav).getByRole('button', { name: 'Diagnostics' }));
    expect(screen.getByRole('button', { name: audioName })).toHaveAccessibleDescription(
      /last 0 s ago/,
    );
    await user.click(screen.getByRole('button', { name: 'Stop fixture session' }));
    expect(screen.getByRole('button', { name: 'Reset fixture' })).toHaveFocus();
    const ledger = screen.getByRole('region', { name: 'Synthetic session ledger' });
    expect(within(ledger).getByRole('heading', { name: 'Last session' })).toBeVisible();
    expect(ledger.querySelectorAll('[data-ledger-id]')).toHaveLength(2);
    expect(ledger.querySelector('[data-ledger-id]')).toHaveAttribute(
      'data-ledger-id',
      'rec.gpu.contention',
    );
    expect(
      within(ledger).queryByRole('button', { name: 'Check audio devices' }),
    ).not.toBeInTheDocument();
  });

  it('sends the native assisted action to Audio settings without claiming that the condition was repaired', async () => {
    const user = userEvent.setup();
    render(shell());
    await user.click(screen.getByRole('button', { name: 'Check audio devices' }));
    const card = document.querySelector('[data-editable-id="settings.audio"]');
    expect(card).not.toBeNull();
    expect(card?.contains(document.activeElement)).toBe(true);
    const nav = screen.getByRole('navigation', { name: 'Page navigation' });
    await user.click(within(nav).getByRole('button', { name: 'Diagnostics' }));
    expect(screen.getByRole('button', { name: audioName })).toHaveAccessibleDescription(
      /active for/,
    );
    expect(
      screen
        .getByRole('region', { name: 'Synthetic session ledger' })
        .querySelectorAll('[data-ledger-id]'),
    ).toHaveLength(2);
  });
});
