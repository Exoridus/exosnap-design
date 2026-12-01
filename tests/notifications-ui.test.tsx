import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useReducer } from 'react';
import { NotificationBell, NotificationCenter } from '../src/components/Notifications';
import {
  createNotifications,
  notificationsReducer,
  type NotificationScenario,
  type NotificationActionRequest,
} from '../src/mocks/notifications';
import { ThemeProvider } from '../src/tokens/theme';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
function Fixture({
  scenario = 'empty',
  onAction = vi.fn(),
}: {
  scenario?: NotificationScenario;
  onAction?: (request: NotificationActionRequest) => void;
}) {
  const [state, dispatch] = useReducer(notificationsReducer, scenario, createNotifications);
  return (
    <ThemeProvider locale="en">
      <NotificationCenter state={state} dispatch={dispatch} onAction={onAction} />
      <button type="button">Outside control</button>
    </ThemeProvider>
  );
}

describe('notification bell and nonmodal hub', () => {
  it('uses an accessible count and a worst-urgency dot, without visible count text', () => {
    const toggle = vi.fn();
    render(
      <ThemeProvider locale="en">
        <NotificationBell
          unreadCount={4}
          worstUnreadTone="success"
          open={false}
          onToggle={toggle}
        />
      </ThemeProvider>,
    );
    const bell = screen.getByRole('button', { name: 'Notifications, 4 unread' });
    expect(bell.textContent).toBe('');
    expect(bell.querySelector('[data-notification-dot]')).toHaveAttribute('data-tone', 'info');
    fireEvent.keyDown(bell, { key: 'Enter' });
    expect(toggle).not.toHaveBeenCalled();
    fireEvent.keyDown(bell, { key: ' ' });
    fireEvent.keyDown(bell, { key: ' ', repeat: true });
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it('opens with Space, keeps unread state, and closes with Escape back to the bell', async () => {
    const user = userEvent.setup();
    render(<Fixture scenario="many" />);
    const bell = screen.getByRole('button', { name: 'Notifications, 6 unread' });
    bell.focus();
    await user.keyboard(' ');
    const hub = screen.getByRole('dialog', { name: 'Notifications' });
    expect(hub).toBeVisible();
    expect(screen.getByRole('button', { name: 'Mark all read' })).toHaveFocus();
    expect(bell).toHaveAccessibleName('Notifications, 6 unread');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(bell).toHaveFocus();
    await user.click(bell);
    await user.click(bell);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('reads and clears history without closing, and keeps focus when controls disappear', async () => {
    const user = userEvent.setup();
    render(<Fixture scenario="many" />);
    await user.click(screen.getByRole('button', { name: 'Notifications, 6 unread' }));
    await user.click(screen.getByRole('button', { name: 'Mark all read' }));
    expect(screen.getByRole('button', { name: /^Notifications$/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(7);
    await user.click(screen.getByRole('button', { name: 'Clear all notifications' }));
    const hub = screen.getByRole('dialog', { name: 'Notifications' });
    expect(within(hub).getByText('You’re all caught up')).toBeVisible();
    expect(hub).toHaveFocus();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('routes actions once, retains the entry, and restores sensible focus after dismissing a row', async () => {
    const user = userEvent.setup(),
      onAction = vi.fn<(request: NotificationActionRequest) => void>();
    render(<Fixture scenario="many" onAction={onAction} />);
    await user.click(screen.getByRole('button', { name: 'Notifications, 6 unread' }));
    const saved = screen.getByRole('listitem', { name: 'Success. Recording saved' });
    await user.click(within(saved).getByRole('button', { name: /^Edit$/ }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction.mock.calls[0][0]).toMatchObject({
      action: 'Edit',
      payload: 'fixture-recording',
    });
    expect(saved).toBeInTheDocument();
    await user.click(within(saved).getByRole('button', { name: 'Dismiss' }));
    expect(saved).not.toBeInTheDocument();
    const next = screen.getByRole('listitem', { name: /Warning\. Window capture/ });
    expect(within(next).getByRole('button', { name: 'Dismiss' })).toHaveFocus();
  });

  it('closes on outside press without stealing the clicked control’s focus', async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    await user.click(screen.getByRole('button', { name: 'Outside control' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Outside control' })).toHaveFocus();
  });

  it('preserves the hub for Studio controls but dismisses outside presses within its application viewport', async () => {
    const user = userEvent.setup();
    render(
      <>
        <div data-testid="desktop-viewport">
          <Fixture scenario="many" />
        </div>
        <button type="button">Studio View</button>
      </>,
    );
    const bell = screen.getByRole('button', { name: 'Notifications, 6 unread' });
    await user.click(bell);
    const hub = screen.getByRole('dialog', { name: 'Notifications' });
    await user.click(screen.getByRole('button', { name: 'Studio View' }));
    expect(hub).toBeVisible();
    expect(bell).toHaveAttribute('aria-expanded', 'true');
    expect(bell).toHaveAccessibleName('Notifications, 6 unread');
    expect(within(hub).getAllByRole('listitem')).toHaveLength(7);
    expect(screen.getByRole('button', { name: 'Studio View' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Outside control' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(bell).toHaveAccessibleName('Notifications, 6 unread');
    expect(screen.getByRole('button', { name: 'Outside control' })).toHaveFocus();
  });

  it('retains long history while bounding rendered rows and reaching its oldest entry', async () => {
    const user = userEvent.setup();
    render(<Fixture scenario="history" />);
    await user.click(screen.getByRole('button', { name: /Notifications, \d+ unread/ }));
    const list = screen.getByRole('list', { name: 'Notification history' });
    expect(list).toHaveAttribute('data-notification-count', '120');
    expect(screen.getAllByRole('listitem').length).toBeLessThan(25);
    fireEvent.scroll(list, { target: { scrollTop: 100_000 } });
    expect(screen.getByRole('listitem', { name: /History event 1$/ })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeLessThan(25);
  });
});
