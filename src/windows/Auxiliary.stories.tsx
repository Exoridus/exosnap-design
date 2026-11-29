import type { Meta, StoryObj } from '@storybook/react-vite';
import { Auxiliary } from './Auxiliary';
const meta = {
  title: 'Windows/Auxiliary',
  component: Auxiliary,
  parameters: { desktop: true, windowSize: [480, 300] },
  args: { surface: 'setup', scenario: 'ready' },
  argTypes: {
    surface: {
      control: 'select',
      options: [
        'setup',
        'updater',
        'region',
        'hud',
        'countdown',
        'notifications',
        'gamepad',
        'recovery',
      ],
    },
  },
} satisfies Meta<typeof Auxiliary>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {};
export const SetupInstalling: Story = { args: { scenario: 'progress' } };
export const Updater: Story = {
  args: { surface: 'updater' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterFailed: Story = {
  args: { surface: 'updater', scenario: 'failed' },
  parameters: { windowSize: [480, 240] },
};
export const RegionSelection: Story = {
  name: 'Region Selection · Drawn',
  args: { surface: 'region', scenario: 'region-selection-drawn' },
  parameters: { windowSize: [1280, 800] },
};
export const RegionSelectionEmpty: Story = {
  args: { surface: 'region', scenario: 'region-selection-empty' },
  parameters: { windowSize: [1280, 800] },
};
export const RegionSelectionLocked: Story = {
  args: { surface: 'region', scenario: 'region-selection-locked' },
  parameters: { windowSize: [1280, 800] },
};
export const RecordingHud: Story = {
  args: { surface: 'hud' },
  parameters: { windowSize: [860, 400] },
};
export const Countdown: Story = {
  args: { surface: 'countdown' },
  parameters: { windowSize: [860, 500] },
};
export const Notifications: Story = {
  name: 'Notice samples',
  args: { surface: 'notifications' },
  parameters: {
    windowSize: [860, 600],
    docs: {
      description: {
        story:
          'Generic shared Notice compositions. The source-backed notification bell and retained history are available under Windows/Notifications.',
      },
    },
  },
};
export const SyntheticGamepad: Story = {
  args: { surface: 'gamepad' },
  parameters: { windowSize: [860, 500] },
};
export const Recovery: Story = {
  args: { surface: 'recovery' },
  parameters: { windowSize: [860, 500] },
};
