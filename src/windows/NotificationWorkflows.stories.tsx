import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from './AppShell';

const meta = {
  title: 'Windows/Notifications',
  component: AppShell,
  parameters: {
    desktop: true,
    windowSize: [1280, 800],
    docs: {
      description: {
        component:
          'Native NotificationBell.qml and NotificationHub.qml in the real application shell. Empty and seven-entry fixtures follow the supplied notification-hub recipes. All entries and actions are local simulation state; no desktop notification or recording file is produced.',
      },
    },
  },
  args: { surface: 'record', scenario: 'notification-hub' },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Empty: Story = {};
export const Many: Story = { args: { scenario: 'notification-hub-many' } };
