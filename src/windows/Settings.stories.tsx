import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from './AppShell';
const meta = {
  title: 'Windows/Settings sections',
  component: AppShell,
  parameters: { desktop: true },
  args: { surface: 'settings', scenario: 'settings-standard' },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Standard: Story = {};
export const Expert: Story = { args: { scenario: 'settings-expert' } };
export const Format: Story = { args: { scenario: 'profile-format-expert-collapsed' } };
export const Quality: Story = { args: { scenario: 'profile-quality-expert-collapsed' } };
export const AudioSources: Story = { args: { scenario: 'profile-audio-expanded' } };
export const AudioEncoding: Story = {
  args: { scenario: 'profile-audio-encoding-expert-collapsed' },
};
export const LegacyMicrophone: Story = { args: { scenario: 'profile-microphone-expert-expanded' } };
export const Output: Story = { args: { scenario: 'profile-output-expert-collapsed' } };
export const Webcam: Story = { args: { scenario: 'profile-webcam-expert-expanded' } };
export const UpdateFailure: Story = { args: { scenario: 'settings-update-failed' } };
export const ManagedUpdates: Story = { args: { scenario: 'settings-update-managed' } };
