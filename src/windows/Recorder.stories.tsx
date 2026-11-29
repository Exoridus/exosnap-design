import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from './AppShell';
const meta = {
  title: 'Windows/Recorder',
  component: AppShell,
  parameters: { desktop: true },
  args: { surface: 'record', scenario: 'ready' },
  argTypes: {
    scenario: {
      control: 'select',
      options: [
        'ready',
        'no-source',
        'recording',
        'paused',
        'completed',
        'countdown',
        'recording-audio-degraded',
        'encoder-unavailable',
        'audio-unavailable',
        'output-unwritable',
        'recovery',
      ],
    },
  },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {};
export const Active: Story = { args: { scenario: 'recording' } };
export const Paused: Story = { args: { scenario: 'paused' } };
export const Review: Story = { args: { scenario: 'completed' } };
export const NoSource: Story = { args: { scenario: 'no-source' } };
export const AudioDegraded: Story = { args: { scenario: 'recording-audio-degraded' } };
export const EncoderUnavailable: Story = { args: { scenario: 'encoder-unavailable' } };
export const Recovery: Story = { args: { scenario: 'recovery' } };
