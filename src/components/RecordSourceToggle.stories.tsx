import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { RecordSourceToggle, type RecordSourceToggleProps } from './RecordSourceToggle';

const meta = {
  title: 'Components/Record source toggle',
  component: RecordSourceToggle,
  tags: ['autodocs'],
  args: {
    shortLabel: 'SYS',
    accessibleLabel: 'System audio',
    glyph: 'speaker',
    available: true,
    checkedState: false,
    errorState: false,
    meterLevel: 0,
    compact: false,
    unavailableReason: '',
    onClick: fn(),
    onContextMenu: fn(),
  },
  render: function Render(args: RecordSourceToggleProps) {
    const [, updateArgs] = useArgs<RecordSourceToggleProps>();
    return (
      <div>
        <p style={{ fontSize: 12, color: 'var(--exo-text-muted)', marginBottom: 16 }}>
          Deterministic source and level fixture · no device is accessed. Availability and failure
          reasons are supplied by the caller.
        </p>
        <RecordSourceToggle
          {...args}
          onClick={() => {
            args.onClick();
            updateArgs({ checkedState: !args.checkedState });
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        component:
          'RecordSourceToggle.qml and ExoTheme.dockFill/dockBorder/dockInk. Checked sources retain accent ring and ink when locked. The level remains visible while unavailable and uses fixed .72/.9 caution/alarm boundaries. A genuinely disabled button sits in a hoverable 400ms tooltip scope.',
      },
    },
  },
} satisfies Meta<typeof RecordSourceToggle>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Off: Story = {};
export const On: Story = { args: { checkedState: true, meterLevel: 0.56 } };
export const Compact: Story = { args: { checkedState: true, compact: true, meterLevel: 0.56 } };
export const LockedActive: Story = {
  args: {
    checkedState: true,
    available: false,
    meterLevel: 0.81,
    unavailableReason: 'Unavailable — the capture setup is locked while a recording runs.',
  },
};
export const Unavailable: Story = {
  args: {
    shortLabel: 'MIC',
    accessibleLabel: 'Microphone',
    glyph: 'mic',
    available: false,
    unavailableReason: 'Unavailable — no microphone was detected.',
  },
};
export const Alarm: Story = { args: { checkedState: true, meterLevel: 0.97 } };
export const Error: Story = {
  args: {
    shortLabel: 'CAM',
    accessibleLabel: 'Webcam',
    glyph: 'webcam',
    errorState: true,
    unavailableReason: 'The selected camera could not be opened. Fixture device error.',
  },
};
export const LabelFallback: Story = {
  args: { glyph: undefined, shortLabel: 'AUD', accessibleLabel: 'Audio source' },
};
