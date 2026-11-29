import { describe, expect, it } from 'vitest';
import {
  createNotifications,
  notificationSummary,
  notificationsReducer,
  resolveNotificationAction,
  type NotificationEvent,
  type NotificationType,
} from '../src/mocks/notifications';

const event = (type: NotificationType, title: string = type): NotificationEvent => ({
  type,
  title,
  body: 'Full notification detail',
  action: 'OpenDiagnostics',
  payload: 'session-1',
  origin: 'fixture',
});
const record = (state: ReturnType<typeof createNotifications>, value: NotificationEvent) =>
  notificationsReducer(state, { type: 'record', event: value, at: 1_786_381_920_000 });

describe('native notification history contract', () => {
  it('records success as read, preserves its action, and shows the worst unread urgency', () => {
    let state = record(createNotifications(), event('Saved'));
    expect(state.entries[0].unread).toBe(false);
    expect(state.entries[0].event.action).toBe('OpenDiagnostics');
    expect(notificationSummary(state)).toEqual({ unreadCount: 0, worstUnreadTone: '' });
    state = record(state, event('LowStorage'));
    state = record(state, event('UpdateAvailable'));
    state = record(state, event('FramesDropped'));
    expect(notificationSummary(state)).toEqual({ unreadCount: 3, worstUnreadTone: 'error' });
    const error = state.entries.find((entry) => entry.event.type === 'LowStorage')!;
    state = notificationsReducer(state, {
      type: 'dismiss',
      key: error.key,
      sequence: error.sequence,
    });
    expect(notificationSummary(state)).toEqual({ unreadCount: 2, worstUnreadTone: 'caution' });
  });

  it.each<NotificationType>([
    'LowStorage',
    'RecoveryAvailable',
    'PresetSwitched',
    'AudioSourceDegraded',
    'AudioDefaultDeviceChanged',
    'UpdateAvailable',
    'WindowCaptureStalled',
  ])('replaces %s in place in history, moves it newest-first and makes it unread again', (type) => {
    let state = record(createNotifications(), event(type, 'Original condition'));
    const original = state.entries[0];
    state = notificationsReducer(state, { type: 'mark-all-read' });
    state = record(state, event('Saved', 'A later completed recording'));
    state = record(state, event(type, 'Condition changed'));
    expect(state.entries).toHaveLength(2);
    expect(state.entries[0]).toMatchObject({
      key: original.key,
      unread: true,
      event: { title: 'Condition changed' },
    });
    expect(state.entries[0].sequence).toBeGreaterThan(original.sequence);
  });

  it('does not cap, expire or collapse ordinary events', () => {
    let state = createNotifications();
    for (let index = 0; index < 1005; index++)
      state = record(state, event(index % 2 ? 'Saved' : 'CaptureActionFailed', `Event ${index}`));
    expect(state.entries).toHaveLength(1005);
    expect(new Set(state.entries.map((entry) => entry.key)).size).toBe(1005);
    expect(state.entries[0].event.title).toBe('Event 1004');
    expect(state.entries.at(-1)?.event.title).toBe('Event 0');
    const opened = notificationsReducer(state, { type: 'open' });
    const closed = notificationsReducer(opened, { type: 'close' });
    expect(closed.entries).toBe(state.entries);
    expect(notificationSummary(closed).unreadCount).toBe(503);
  });

  it('validates the action against the exact current event and marks only that entry read', () => {
    let state = record(createNotifications(), event('UpdateAvailable'));
    state = record(state, event('FramesDropped'));
    const target = state.entries[1];
    const action = {
      key: target.key,
      sequence: target.sequence,
      action: 'OpenDiagnostics' as const,
    };
    expect(resolveNotificationAction(state, action)).toEqual({ ...action, payload: 'session-1' });
    expect(resolveNotificationAction(state, { ...action, action: 'Edit' })).toBeNull();
    const next = notificationsReducer(state, { type: 'trigger', ...action });
    expect(next.entries).toHaveLength(2);
    expect(next.entries[0].unread).toBe(true);
    expect(next.entries[1].unread).toBe(false);
    expect(next.entries[1].event).toBe(target.event);
    state = record(next, event('UpdateAvailable', 'Replacement update'));
    expect(resolveNotificationAction(state, action)).toBeNull();
    expect(notificationsReducer(state, { type: 'trigger', ...action })).toBe(state);
  });

  it('dismisses explicitly, keeps sequence identity after Clear all, and ignores stale dismissals', () => {
    let state = record(createNotifications(), event('UpdateAvailable'));
    const first = state.entries[0];
    state = record(state, event('UpdateAvailable'));
    expect(
      notificationsReducer(state, { type: 'dismiss', key: first.key, sequence: first.sequence }),
    ).toBe(state);
    state = notificationsReducer(state, { type: 'open' });
    const cleared = notificationsReducer(state, { type: 'dismiss-all' });
    expect(cleared.entries).toEqual([]);
    expect(cleared.hubOpen).toBe(true);
    expect(cleared.nextSequence).toBe(state.nextSequence);
    const next = record(cleared, event('Saved'));
    expect(next.entries[0].sequence).toBeGreaterThan(first.sequence);
  });

  it('keeps the explicit native many-fixture order and deterministic timestamps', () => {
    const first = createNotifications('many');
    expect(first).toEqual(createNotifications('many'));
    expect(first.entries.map((entry) => entry.event.type)).toEqual([
      'Saved',
      'WindowCaptureStalled',
      'LowStorage',
      'RecoveryAvailable',
      'SettingsSaveFailed',
      'HotkeyConflict',
      'FramesDropped',
    ]);
    expect(notificationSummary(first)).toEqual({ unreadCount: 6, worstUnreadTone: 'error' });
  });
});
