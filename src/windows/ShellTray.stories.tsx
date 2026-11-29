import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { ShellTray } from './ShellTray';

const meta = {
  title: 'Windows/Shell tray',
  component: ShellTray,
  tags: ['autodocs'],
  args: {
    tooltip: 'ExoSnap — Ready',
    iconState: 'idle',
    unreadCount: 0,
    recordItem: { text: 'Start recording', icon: 'record', enabled: true, action: 'start' },
    pauseResumeItem: { text: 'Pause recording', icon: 'pause', enabled: false, action: 'pause' },
    stopItem: { text: 'Stop recording', icon: 'stop', enabled: false, action: 'stop' },
    onTransport: fn(),
    onShowWindow: fn(),
    onOpenOutputFolder: fn(),
    onNotifications: fn(),
    onQuit: fn(),
  },
  render: (args) => (
    <div>
      <p style={{ color: 'var(--exo-text-muted)', fontSize: 12, marginBottom: 12 }}>
        Notification-area fixture · click to request the window; right-click or Shift+F10 to open
        its menu. Browser actions do not control an operating-system tray.
      </p>
      <ShellTray {...args} />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component:
          'ShellTray.qml presentation with caller-owned TrayAdapter rows. Every transport row stays present; unavailable commands are disabled. The optional blocked reason is the only menu caption. Notifications includes the unread count; all native side effects remain explicit caller requests.',
      },
    },
  },
} satisfies Meta<typeof ShellTray>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Ready: Story = {};
export const Paused: Story = {
  args: {
    tooltip: 'ExoSnap — Paused',
    iconState: 'paused',
    unreadCount: 3,
    recordItem: { text: 'Start recording', icon: 'record', enabled: false, action: 'start' },
    pauseResumeItem: { text: 'Resume recording', icon: 'run', enabled: true, action: 'resume' },
    stopItem: { text: 'Stop recording', icon: 'stop', enabled: true, action: 'stop' },
  },
};
export const Blocked: Story = {
  args: {
    tooltip: 'ExoSnap — Ready',
    blockedReason: 'Cannot record: select a source',
    recordItem: { text: 'Start recording', icon: 'record', enabled: false, action: 'start' },
  },
};
export const Inactive: Story = { args: { active: false } };
