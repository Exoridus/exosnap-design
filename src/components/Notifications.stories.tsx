import { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Button } from './index';
import { NotificationBell, NotificationCenter, type NotificationBellProps } from './Notifications';
import {
  createNotifications,
  notificationActionLabels,
  notificationsReducer,
  type NotificationActionRequest,
  type NotificationScenario,
  type NotificationsAction,
} from '../mocks/notifications';
import { useText } from '../locales';
import { useTheme } from '../tokens/theme';
import { eventArg, familyParameters, Playground, sourceParameters } from './playgroundShared';

const meta = {
  title: 'Components/Notifications',
  tags: ['autodocs'],
  parameters: familyParameters(
    'The native title-band bell and retained notification history. Every event remains until dismissed; transient toast and system notification integration are outside this session model.',
  ),
} satisfies Meta;
export default meta;

type BellArgs = Omit<NotificationBellProps, 'buttonRef' | 'controls'>;
export const Bell: StoryObj<BellArgs> = {
  args: { unreadCount: 3, worstUnreadTone: 'error', open: false, onToggle: fn() },
  argTypes: {
    unreadCount: { control: { type: 'number', min: 0, step: 1 } },
    worstUnreadTone: { control: 'select', options: ['', 'info', 'success', 'caution', 'error'] },
    open: { control: 'boolean' },
    onToggle: eventArg,
  },
  parameters: sourceParameters(
    ['NotificationBell.qml'],
    'The 40 × 40 band cell uses the original four bell paths. Count is accessible text only; an unread success paints as information. Space toggles, Enter does not.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<BellArgs>();
    return (
      <Playground
        title="Notification bell"
        description="Inspect the urgency dot and the focused, open and read treatments."
        sources={['NotificationBell.qml']}
        states={(['', 'info', 'success', 'caution', 'error'] as const).map((tone) => ({
          label: tone || 'Read',
          content: (
            <NotificationBell
              unreadCount={tone ? 1 : 0}
              worstUnreadTone={tone}
              open={false}
              onToggle={() => {}}
            />
          ),
        }))}
      >
        <NotificationBell
          {...args}
          onToggle={() => {
            args.onToggle();
            updateArgs({ open: !args.open });
          }}
        />
      </Playground>
    );
  },
};

interface HubArgs {
  scenario: NotificationScenario;
  open: boolean;
  onAction: (request: NotificationActionRequest) => void;
}
function HubExample({
  scenario,
  open,
  onOpenChange,
  onAction,
}: HubArgs & { onOpenChange: (open: boolean) => void }) {
  const [state, setState] = useState(() => createNotifications(scenario));
  const current = useRef(state);
  current.current = state;
  const [lastAction, setLastAction] = useState('');
  const text = useText(),
    { locale } = useTheme();
  useEffect(() => {
    setState(createNotifications(scenario));
    setLastAction('');
  }, [scenario]);
  const dispatch = (action: NotificationsAction) => {
    const next = notificationsReducer({ ...current.current, hubOpen: open }, action);
    current.current = next;
    setState(next);
    if (next.hubOpen !== open) onOpenChange(next.hubOpen);
  };
  return (
    <div className="notification-playground">
      <div className="notification-playground-band">
        <NotificationCenter
          id="notification-playground"
          state={{ ...state, hubOpen: open }}
          dispatch={dispatch}
          onAction={(request) => {
            onAction(request);
            setLastAction(notificationActionLabels[request.action][locale]);
          }}
        />
      </div>
      <div className="notification-playground-controls">
        <Button size="compact" onClick={() => dispatch({ type: 'reset', scenario, open })}>
          {text('Beispiel zurücksetzen', 'Reset fixture')}
        </Button>
        <Button
          size="compact"
          onClick={() =>
            dispatch({
              type: 'record',
              event: {
                type: 'Saved',
                origin: 'fixture',
                title: { de: 'Aufnahme gespeichert', en: 'Recording saved' },
                body: 'Example recording.mkv',
                action: 'Edit',
              },
            })
          }
        >
          {text('Gespeicherte Aufnahme hinzufügen', 'Add saved example')}
        </Button>
      </div>
      <p className="notification-playground-result" role="status">
        {lastAction
          ? text(`Beispielaktion: ${lastAction}`, `Example action: ${lastAction}`)
          : text(
              'Aktionen erscheinen hier und im Actions-Panel. Es werden keine Dateien geöffnet.',
              'Actions appear here and in the Actions panel. No files are opened.',
            )}
      </p>
    </div>
  );
}

export const Hub: StoryObj<HubArgs> = {
  name: 'Hub · native fixture',
  args: { scenario: 'many', open: true, onAction: fn() },
  argTypes: {
    scenario: {
      control: 'select',
      options: ['empty', 'many', 'information', 'history'],
      description: 'Changing this fixture explicitly starts a new local notification session.',
    },
    open: { control: 'boolean' },
    onAction: eventArg,
  },
  parameters: sourceParameters(
    ['NotificationHub.qml', 'NotificationBell.qml'],
    'The native seven-event fixture, with deterministic 17:12 timestamps. Mark/read/dismiss/clear and action callbacks use the shared reducer; the bell and open Control stay synchronized. The list retains all records and measures visible rows for windowed rendering.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<HubArgs>();
    return (
      <Playground
        title="Notification history"
        description="Open and close the hub, read entries, dismiss them, and exercise their retained actions."
        sources={['NotificationBell.qml', 'NotificationHub.qml']}
      >
        <HubExample {...args} onOpenChange={(open) => updateArgs({ open })} />
      </Playground>
    );
  },
};
export const Empty: StoryObj<HubArgs> = {
  ...Hub,
  name: 'Hub · empty',
  args: { ...Hub.args, scenario: 'empty' },
};
export const LongHistory: StoryObj<HubArgs> = {
  ...Hub,
  name: 'Hub · 120 retained entries',
  args: { ...Hub.args, scenario: 'history' },
};
