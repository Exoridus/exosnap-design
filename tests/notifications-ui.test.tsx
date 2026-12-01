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
import { Workbench } from '../src/workflows/Workbench';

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
  workspace = false,
}: {
  scenario?: NotificationScenario;
  onAction?: (request: NotificationActionRequest) => void;
  workspace?: boolean;
}) {
  const [state, dispatch] = useReducer(notificationsReducer, scenario, createNotifications);
  const contents = (
    <>
      <NotificationCenter state={state} dispatch={dispatch} onAction={onAction} />
      <button type="button">Outside control</button>
    </>
  );
  return workspace ? (
    <Workbench storyId="windows-notifications--workspace-boundary" globals={{ locale: 'en' }}>
      {contents}
    </Workbench>
  ) : (
    <ThemeProvider locale="en">{contents}</ThemeProvider>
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

  it('keeps notification state open through workspace appearance changes, then dismisses on a product outside press', async () => {
    const user = userEvent.setup();
    render(<Fixture scenario="many" workspace />);
    await user.click(screen.getByRole('button', { name: 'Notifications, 6 unread' }));
    const hub = screen.getByRole('dialog', { name: 'Notifications' });
    const view = screen.getByRole('button', { name: 'View settings' });
    await user.click(view);
    expect(hub).toBeVisible();
    await user.selectOptions(screen.getByLabelText('Studio theme'), 'light');
    expect(hub).toBeVisible();
    expect(hub.closest('.exo-theme')).toHaveAttribute('data-theme', 'light');
    await user.selectOptions(screen.getByLabelText('Studio locale'), 'de');
    expect(hub).toHaveAccessibleName('Benachrichtigungen');
    expect(screen.getByRole('button', { name: 'Benachrichtigungen, 6 ungelesen' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(within(hub).getAllByRole('listitem')).toHaveLength(7);
    await user.click(view);
    expect(hub).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Outside control' }));
    expect(hub).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Outside control' })).toHaveFocus();
  });

  it('lets workspace disclosures and import consume Escape before the hub, while closed View still dismisses it', async () => {
    const user = userEvent.setup();
    render(<Fixture scenario="many" workspace />);
    const bell = screen.getByRole('button', { name: 'Notifications, 6 unread' });
    await user.click(bell);
    const view = screen.getByRole('button', { name: 'View settings' });
    await user.click(view);
    await user.keyboard('{Escape}');
    expect(view).toHaveAttribute('aria-expanded', 'false');
    expect(view).toHaveFocus();
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();
    expect(bell).toHaveFocus();

    await user.click(bell);
    const exportOptions = screen.getByRole('button', { name: 'Export options' });
    await user.click(exportOptions);
    await user.click(screen.getByRole('button', { name: 'Import' }));
    expect(screen.getByLabelText('Experiment JSON')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Import design' })).not.toBeInTheDocument();
    expect(exportOptions).toHaveFocus();
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();
    expect(bell).toHaveFocus();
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
