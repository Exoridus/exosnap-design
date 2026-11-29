import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from './AppShell';

const meta = {
  title: 'Windows/Diagnostics ledger',
  component: AppShell,
  parameters: {
    desktop: true,
    windowSize: [1280, 800],
    docs: {
      description: {
        component:
          'A bounded synthetic Diagnostics session using native ExoLedgerCard identities and callbacks. Occurrences seek the existing local Editor; Show in log filters explicit fixture records; Check audio devices opens local Audio settings. No live measurements or OS repairs occur. These stories do not reproduce the complete native live-degraded or after-stop screenshot families.',
      },
    },
  },
  args: { surface: 'diagnostics', scenario: 'diagnostics-ledger' },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Current: Story = {};
export const AfterStop: Story = { args: { scenario: 'diagnostics-ledger-stopped' } };
