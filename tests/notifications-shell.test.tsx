import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { AppShell } from '../src/windows/AppShell';
import { ThemeProvider } from '../src/tokens/theme';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
describe('recording notification integration', () => {
  it('records one Saved entry on stop, keeps it across navigation and routes its Editor action', async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <ThemeProvider locale="en">
          <AppShell />
        </ThemeProvider>
      </StrictMode>,
    );
    await user.click(
      within(document.querySelector('.record-start-split') as HTMLElement).getByRole('button', {
        name: 'Record',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    const bell = screen.getByRole('button', { name: 'Notifications' });
    await user.click(bell);
    const hub = screen.getByRole('dialog', { name: 'Notifications' });
    const saved = within(hub).getByRole('listitem', { name: 'Success. Recording saved' });
    expect(saved).toHaveAttribute('data-origin', 'simulation');
    expect(saved).toHaveAttribute('data-unread', 'false');
    expect(within(hub).getAllByRole('listitem')).toHaveLength(1);
    await user.click(within(saved).getByRole('button', { name: /^Edit$/ }));
    expect(document.querySelector('.editor-root')).toBeInTheDocument();
    expect(saved).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await user.click(
      within(screen.getByRole('navigation', { name: 'Page navigation' })).getByRole('button', {
        name: 'Record',
      }),
    );
    await user.click(bell);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Show in folder' }));
    expect(screen.getByRole('dialog', { name: 'Show in folder' })).toHaveTextContent(
      'No file was created',
    );
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Mark all read' })).toHaveFocus();
  });

  it('opens the supplied empty/many presets without inventing a completed recording event on mount', () => {
    const { unmount } = render(
      <ThemeProvider locale="en">
        <AppShell scenario="notification-hub" />
      </ThemeProvider>,
    );
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
    expect(screen.getByText('You’re all caught up')).toBeVisible();
    unmount();
    render(
      <ThemeProvider locale="en">
        <AppShell scenario="notification-hub-many" />
      </ThemeProvider>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(7);
    expect(screen.getByRole('button', { name: 'Notifications, 6 unread' })).toBeVisible();
  });
});
