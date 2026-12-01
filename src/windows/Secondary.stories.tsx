import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from './AppShell';
const meta = {
  title: 'Windows/Settings and diagnostics',
  component: AppShell,
  parameters: { desktop: true },
  args: { surface: 'settings', scenario: 'settings-standard' },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Settings: Story = {};
export const ExpertSettings: Story = { args: { scenario: 'settings-expert' } };
export const Diagnostics: Story = {
  args: { surface: 'diagnostics', scenario: 'diagnostics-healthy' },
};
export const Degraded: Story = {
  args: { surface: 'diagnostics', scenario: 'diagnostics-degraded' },
};
export const Logs: Story = { args: { surface: 'logs' } };
export const LogsEmpty: Story = { args: { surface: 'logs', scenario: 'empty' } };
export const LogsLongMessage: Story = { args: { surface: 'logs', scenario: 'long-message' } };
export const About: Story = { args: { surface: 'about' } };
