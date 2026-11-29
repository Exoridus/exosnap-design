import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { RecordActionButton } from './RecordActionButton';

const meta = {
  title: 'Components/Record action button',
  component: RecordActionButton,
  tags: ['autodocs'],
  args: {
    accessibleLabel: 'Pause recording',
    text: 'Pause',
    glyph: 'pause',
    available: true,
    unavailableReason: '',
    round: true,
    emphasised: false,
    emphasisOutlined: false,
    compact: false,
    onClick: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          'RecordActionButton.qml. Round 44/36px secondary controls share source-toggle dock styling. Emphasised rectangular actions reserve132/112px. Stop uses the error color; while paused it becomes outlined beside the filled Resume. Caller-supplied availability remains real disabled state with a reachable reason tooltip, and state changes never claim focus.',
      },
    },
  },
} satisfies Meta<typeof RecordActionButton>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Pause: Story = {};
export const Compact: Story = { args: { compact: true } };
export const Resume: Story = {
  args: {
    accessibleLabel: 'Resume recording',
    text: 'Resume',
    glyph: undefined,
    round: false,
    emphasised: true,
  },
};
export const Stop: Story = {
  args: {
    accessibleLabel: 'Stop recording',
    text: 'Stop',
    glyph: undefined,
    round: false,
    emphasised: true,
    emphasisColor: 'var(--exo-error)',
    emphasisTextColor: 'var(--exo-error-ink)',
  },
};
export const PausedStop: Story = { args: { ...Stop.args, emphasisOutlined: true } };
export const Unavailable: Story = {
  args: {
    accessibleLabel: 'Capture frame',
    text: 'Frame',
    glyph: 'shutter',
    available: false,
    unavailableReason: 'Unavailable — the preview has not produced a frame yet.',
  },
};
export const EditReview: Story = {
  args: {
    accessibleLabel: 'Edit finalized recording',
    text: 'Edit',
    glyph: undefined,
    round: false,
  },
};
