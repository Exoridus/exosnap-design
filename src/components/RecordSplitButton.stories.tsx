import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { RecordSplitButton } from './RecordSplitButton';

const meta = {
  title: 'Components/Recorder controls',
  component: RecordSplitButton,
  tags: ['autodocs'],
  args: {
    canStart: true,
    countdownActive: false,
    preparing: false,
    finalizing: false,
    savingProgress: -1,
    compact: false,
    onStart: fn(),
    onCancelCountdown: fn(),
    onCountdownChange: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          'Released RecordSplitButton.qml. The main face starts immediately and resets a prior countdown choice; the chevron offers 3, 5 and 10 seconds. Hover opens it after 250 ms. State and native recording are caller-owned; these are deterministic presentation fixtures.',
      },
    },
  },
} satisfies Meta<typeof RecordSplitButton>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Ready: Story = {};
export const Compact: Story = { args: { compact: true } };
export const Unavailable: Story = { args: { canStart: false } };
export const Countdown: Story = { args: { canStart: false, countdownActive: true } };
export const Preparing: Story = { args: { canStart: false, preparing: true } };
export const Finalizing: Story = { args: { canStart: false, finalizing: true } };
export const FinalizingMeasured: Story = {
  args: { canStart: false, finalizing: true, savingProgress: 0.42 },
};
