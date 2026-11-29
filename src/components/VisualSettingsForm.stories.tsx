import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { VisualSettingsForm, type VisualSettingsRow } from './VisualSettingsForm';
const rows: VisualSettingsRow[] = [
  {
    id: 'resolution',
    sourceId: 'camera-1',
    itemId: 'scene-camera',
    editRevision: 1,
    action: 'resolution',
    kind: 'select',
    label: 'Resolution',
    value: '720p',
    choices: [
      { value: '720p', label: '1280 × 720' },
      { value: '1080p', label: '1920 × 1080' },
    ],
  },
  {
    id: 'rate',
    sourceId: 'camera-1',
    itemId: 'scene-camera',
    editRevision: 1,
    action: 'rate',
    kind: 'select',
    label: 'Frame rate',
    value: 30,
    choices: [
      { value: 30, label: '30 fps' },
      { value: 60, label: '60 fps' },
    ],
  },
  {
    id: 'properties',
    sourceId: 'camera-1',
    itemId: 'scene-camera',
    editRevision: 1,
    action: 'driver',
    kind: 'action',
    label: 'Open camera properties',
    runtime: true,
  },
];
const meta = {
  title: 'Components/Visual settings form',
  component: VisualSettingsForm,
  args: { rows, onSelect: fn(), onAction: fn() },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof VisualSettingsForm>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {
  render: function Playground(args) {
    const [, update] = useArgs();
    return (
      <div style={{ maxWidth: 560 }}>
        <VisualSettingsForm
          {...args}
          onSelect={(row, value) => {
            args.onSelect(row, value);
            update({
              rows: args.rows.map((item) => (item.id === row.id ? { ...item, value } : item)),
            });
          }}
        />
      </div>
    );
  },
};
export const Unavailable: Story = {
  args: { rows: rows.map((row) => ({ ...row, enabled: false })) },
};
