import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type Ref,
  type RefObject,
} from 'react';
import { Icon } from './index';
import { Editable } from '../inspector/Editable';
import { useDesign } from '../inspector/context';
import { useText } from '../locales';
import { useTheme } from '../tokens/theme';
import {
  notificationActionLabels,
  notificationSummary,
  notificationText,
  notificationTimestamp,
  notificationTone,
  resolveNotificationAction,
  type NotificationActionRequest,
  type NotificationActionTarget,
  type NotificationEntry,
  type NotificationsAction,
  type NotificationsState,
  type NotificationTone,
} from '../mocks/notifications';
import './notifications.css';

export interface NotificationBellProps {
  unreadCount: number;
  worstUnreadTone: NotificationTone | '';
  open: boolean;
  onToggle: () => void;
  controls?: string;
  buttonRef?: Ref<HTMLButtonElement>;
}
/** The four native ShapePaths, with the original 16 × 16 view box and 1.4 px stroke. */
export function NotificationBell({
  unreadCount,
  worstUnreadTone,
  open,
  onToggle,
  controls,
  buttonRef,
}: NotificationBellProps) {
  const text = useText();
  return (
    <button
      type="button"
      ref={buttonRef}
      className="exo-notification-bell"
      aria-label={
        unreadCount > 0
          ? text(
              `Benachrichtigungen, ${unreadCount} ungelesen`,
              `Notifications, ${unreadCount} unread`,
            )
          : text('Benachrichtigungen', 'Notifications')
      }
      title={text('Benachrichtigungen', 'Notifications')}
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      aria-haspopup="dialog"
      onClick={onToggle}
      onKeyDown={(event) => {
        // This native title-band Item explicitly activates with Space, not Enter.
        if (event.key === 'Enter') {
          event.preventDefault();
          event.stopPropagation();
        }
        if (event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) onToggle();
        }
      }}
    >
      <svg
        viewBox="0 0 16 16"
        width="16"
        height="16"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.2 11.4H3.6V7.4C3.6 4.5 5.6 2.6 8 2.6C10.4 2.6 12.4 4.5 12.4 7.4V11.4H13.8" />
        <path d="M2.2 11.4H13.8" />
        <path d="M6.6 11.9C6.9 13.4 9.1 13.4 9.4 11.9" />
        <path d="M8 2.6V1.4" />
      </svg>
      {unreadCount > 0 && (
        <span
          data-notification-dot
          data-tone={worstUnreadTone === 'success' ? 'info' : worstUnreadTone || 'info'}
          aria-hidden="true"
        />
      )}
    </button>
  );
}

export interface NotificationHubProps {
  id?: string;
  open: boolean;
  entries: readonly NotificationEntry[];
  anchorRef?: RefObject<HTMLElement | null>;
  onClose: (reason: 'escape' | 'outside') => void;
  onMarkAllRead: () => void;
  onDismissAll: () => void;
  onDismiss: (entry: NotificationEntry) => void;
  onAction: (target: NotificationActionTarget) => void;
}

export function NotificationHub({
  id = 'notifications',
  open,
  entries,
  anchorRef,
  onClose,
  onMarkAllRead,
  onDismissAll,
  onDismiss,
  onAction,
}: NotificationHubProps) {
  const text = useText(),
    { locale } = useTheme(),
    design = useDesign();
  const accessibleId = useId();
  const panel = useRef<HTMLDivElement>(null),
    list = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<number | 'panel' | null>(null);
  const savedScroll = useRef(0);
  const [viewport, setViewport] = useState({ top: 0, height: 360 });
  const [heights, setHeights] = useState<Record<number, number>>({});
  const offsets = useMemo(() => {
    const result = [0];
    for (const entry of entries) result.push(result.at(-1)! + (heights[entry.sequence] ?? 128));
    return result;
  }, [entries, heights]);
  const total = offsets.at(-1) ?? 0;
  const top = Math.max(0, Math.min(viewport.top, total - viewport.height));
  let start = 0,
    end = entries.length;
  // Small native fixtures remain fully mounted. Large histories use measured rows;
  // only rendering is bounded — the reducer never evicts a notification.
  if (entries.length > 30) {
    const first = Math.max(
      0,
      offsets.findIndex((offset, index) => index < entries.length && offsets[index + 1] > top),
    );
    start = Math.max(0, first - 3);
    end = first;
    while (end < entries.length && offsets[end] < top + viewport.height) end++;
    end = Math.min(entries.length, end + 4);
  }
  const visibleEntries = entries.slice(start, end);
  const rowSignature = visibleEntries.map((entry) => entry.sequence).join(',');

  useLayoutEffect(() => {
    if (!open) return;
    if (list.current) list.current.scrollTop = savedScroll.current;
    (
      panel.current?.querySelector<HTMLButtonElement>('[data-hub-primary-focus]') ?? panel.current
    )?.focus({ preventScroll: true });
  }, [open]);
  useLayoutEffect(() => {
    if (!open || pendingFocus.current === null) return;
    const desired = pendingFocus.current;
    pendingFocus.current = null;
    const target =
      desired === 'panel'
        ? panel.current
        : panel.current?.querySelector<HTMLButtonElement>(
            `[data-notification-sequence="${desired}"] [data-notification-dismiss]`,
          );
    (
      target ??
      panel.current?.querySelector<HTMLButtonElement>('[data-hub-primary-focus]') ??
      panel.current
    )?.focus({ preventScroll: true });
  }, [entries, open]);
  useEffect(() => {
    if (!open || design?.enabled) return;
    const viewport =
      anchorRef?.current?.closest('[data-testid="desktop-viewport"]') ??
      panel.current?.closest('[data-testid="desktop-viewport"]');
    const outside = (event: globalThis.PointerEvent) => {
      const target = event.target;
      if (
        !(target instanceof Node) ||
        // Studio controls are outside the simulated application, as for NativePopup.
        (viewport && !viewport.contains(target)) ||
        panel.current?.contains(target) ||
        anchorRef?.current?.contains(target)
      )
        return;
      onClose('outside');
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      onClose('escape');
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open, onClose, anchorRef, design?.enabled]);
  useLayoutEffect(() => {
    if (!open || !list.current) return;
    const element = list.current;
    const measure = () => {
      const measured: Record<number, number> = {};
      element.querySelectorAll<HTMLElement>('[data-notification-sequence]').forEach((row) => {
        if (row.offsetHeight > 0)
          measured[Number(row.dataset.notificationSequence)] = row.offsetHeight;
      });
      setHeights((old) =>
        Object.entries(measured).every(([key, height]) => old[Number(key)] === height)
          ? old
          : { ...old, ...measured },
      );
      if (element.clientHeight)
        setViewport((old) =>
          old.height === element.clientHeight ? old : { ...old, height: element.clientHeight },
        );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element
      .querySelectorAll<HTMLElement>('[data-notification-sequence]')
      .forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [open, rowSignature]);

  if (!open) return null;
  const toneNames: Record<NotificationTone, string> = {
    success: text('Erfolg', 'Success'),
    info: text('Information', 'Information'),
    caution: text('Warnung', 'Warning'),
    error: text('Fehler', 'Error'),
  };
  const scrollToRow = (index: number, lastButton = false) => {
    const targetTop = offsets[index];
    savedScroll.current = targetTop;
    if (list.current) list.current.scrollTop = targetTop;
    setViewport((old) => ({ ...old, top: targetTop }));
    requestAnimationFrame(() => {
      const buttons = list.current?.querySelectorAll<HTMLButtonElement>(
        `[data-notification-sequence="${entries[index].sequence}"] button`,
      );
      (lastButton ? buttons?.[buttons.length - 1] : buttons?.[0])?.focus();
    });
  };
  return (
    <Editable
      id={`${id}.hub`}
      name="NotificationHub"
      source="app/quick/ExoSnap/Quick/NotificationHub.qml"
      className="exo-notification-hub-frame"
      layout="flex"
    >
      <div
        ref={panel}
        id={`${id}-hub`}
        role="dialog"
        aria-modal="false"
        aria-labelledby={`${accessibleId}-title`}
        tabIndex={-1}
        className="exo-notification-hub"
        data-empty={entries.length === 0}
      >
        <header className="exo-notification-header">
          <h2 id={`${accessibleId}-title`}>{text('Benachrichtigungen', 'Notifications')}</h2>
          {entries.length > 0 && (
            <div className="exo-notification-header-actions">
              <button type="button" data-hub-primary-focus onClick={onMarkAllRead}>
                {text('Alle als gelesen markieren', 'Mark all read')}
              </button>
              <button
                type="button"
                aria-label={text('Alle Benachrichtigungen löschen', 'Clear all notifications')}
                onClick={() => {
                  pendingFocus.current = 'panel';
                  savedScroll.current = 0;
                  setViewport((old) => ({ ...old, top: 0 }));
                  onDismissAll();
                }}
              >
                {text('Alle löschen', 'Clear all')}
              </button>
            </div>
          )}
        </header>
        {entries.length === 0 ? (
          <div className="exo-notification-empty">
            <strong>{text('Alles erledigt', 'You’re all caught up')}</strong>
            <p>
              {text(
                'Hinweise zu Einstellungen, Updates und Speicherplatz erscheinen hier.',
                'Advisories about settings, updates and disk space land here.',
              )}
            </p>
          </div>
        ) : (
          <div
            ref={list}
            role="list"
            aria-label={text('Benachrichtigungsverlauf', 'Notification history')}
            data-notification-count={entries.length}
            className="exo-notification-history"
            onScroll={(event) => {
              savedScroll.current = event.currentTarget.scrollTop;
              setViewport({
                top: savedScroll.current,
                height: event.currentTarget.clientHeight || 360,
              });
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Tab' || !list.current) return;
              const buttons = Array.from(
                list.current.querySelectorAll<HTMLButtonElement>('button'),
              );
              if (
                !event.shiftKey &&
                document.activeElement === buttons.at(-1) &&
                end < entries.length
              ) {
                event.preventDefault();
                scrollToRow(end);
              } else if (event.shiftKey && document.activeElement === buttons[0] && start > 0) {
                event.preventDefault();
                scrollToRow(start - 1, true);
              }
            }}
          >
            {start > 0 && <div aria-hidden="true" style={{ height: offsets[start] }} />}
            {visibleEntries.map((entry, localIndex) => {
              const index = start + localIndex,
                tone = notificationTone(entry.event.type);
              const title = notificationText(entry.event.title, locale),
                body = notificationText(entry.event.body, locale);
              const bodyId = `${accessibleId}-body-${entry.sequence}`;
              const actions = [entry.event.action, entry.event.secondaryAction].filter(
                (action) => action !== undefined,
              );
              return (
                <div
                  role="listitem"
                  aria-label={`${toneNames[tone]}. ${title}`}
                  aria-describedby={body ? bodyId : undefined}
                  aria-posinset={index + 1}
                  aria-setsize={entries.length}
                  key={`${entry.key}-${entry.sequence}`}
                  data-notification-sequence={entry.sequence}
                  data-unread={entry.unread}
                  data-tone={tone}
                  data-origin={entry.event.origin}
                  className="exo-notification-entry"
                >
                  <Editable
                    id={`${id}.entry.${entry.key}`}
                    name="NotificationEntry"
                    source="app/quick/ExoSnap/Quick/NotificationHub.qml"
                  >
                    <Icon
                      name={
                        tone === 'success'
                          ? 'check'
                          : tone === 'caution'
                            ? 'warning'
                            : tone === 'error'
                              ? 'close'
                              : 'info'
                      }
                      size={14}
                      className="exo-notification-tone"
                    />
                    <div className="exo-notification-entry-content">
                      <div className="exo-notification-entry-heading">
                        <strong>{title}</strong>
                        <time dateTime={new Date(entry.receivedAt).toISOString()}>
                          {notificationTimestamp(entry.receivedAt)}
                        </time>
                        <button
                          type="button"
                          data-notification-dismiss
                          aria-label={text('Ausblenden', 'Dismiss')}
                          onClick={() => {
                            pendingFocus.current =
                              entries[index + 1]?.sequence ??
                              entries[index - 1]?.sequence ??
                              'panel';
                            onDismiss(entry);
                          }}
                        >
                          <Icon name="close" size={12} />
                        </button>
                      </div>
                      {body && <p id={bodyId}>{body}</p>}
                      {actions.length > 0 && (
                        <div className="exo-notification-entry-actions">
                          {actions.map((action, actionIndex) => (
                            <button
                              type="button"
                              key={`${action}-${actionIndex}`}
                              onClick={() =>
                                onAction({ key: entry.key, sequence: entry.sequence, action })
                              }
                            >
                              {notificationActionLabels[action][locale]}
                              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                                <path
                                  d="M4.92 9.48 7.44 6 4.92 2.52"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.6"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </Editable>
                </div>
              );
            })}
            {end < entries.length && (
              <div aria-hidden="true" style={{ height: total - offsets[end] }} />
            )}
          </div>
        )}
      </div>
    </Editable>
  );
}

export interface NotificationCenterProps {
  id?: string;
  state: NotificationsState;
  dispatch: Dispatch<NotificationsAction>;
  onAction: (request: NotificationActionRequest) => void;
}
/** One shared state owns the bell, history and open flag; closing never marks entries read. */
export function NotificationCenter({
  id = 'notifications',
  state,
  dispatch,
  onAction,
}: NotificationCenterProps) {
  const anchor = useRef<HTMLDivElement>(null),
    bell = useRef<HTMLButtonElement>(null);
  const current = useRef(state);
  current.current = state;
  const design = useDesign();
  const close = (reason: 'escape' | 'outside') => {
    dispatch({ type: 'close' });
    if (reason === 'escape') bell.current?.focus({ preventScroll: true });
  };
  return (
    <div ref={anchor} className="exo-notification-center">
      <Editable
        id={`${id}.bell`}
        name="NotificationBell"
        source="app/quick/ExoSnap/Quick/NotificationBell.qml"
        as="span"
        className="exo-notification-bell-frame"
      >
        <NotificationBell
          {...notificationSummary(state)}
          open={state.hubOpen}
          controls={`${id}-hub`}
          buttonRef={bell}
          onToggle={() => {
            if (design?.enabled) return;
            dispatch({ type: 'toggle' });
          }}
        />
      </Editable>
      <NotificationHub
        id={id}
        open={state.hubOpen}
        entries={state.entries}
        anchorRef={anchor}
        onClose={close}
        onMarkAllRead={() => dispatch({ type: 'mark-all-read' })}
        onDismissAll={() => dispatch({ type: 'dismiss-all' })}
        onDismiss={(entry) =>
          dispatch({ type: 'dismiss', key: entry.key, sequence: entry.sequence })
        }
        onAction={(target) => {
          const request = resolveNotificationAction(current.current, target);
          if (!request) return;
          dispatch({ type: 'trigger', ...target });
          onAction(request);
        }}
      />
    </div>
  );
}
