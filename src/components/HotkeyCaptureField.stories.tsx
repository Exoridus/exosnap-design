import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { HotkeyCaptureField, type HotkeyCaptureFieldProps } from './HotkeyCaptureField';
const meta = {
  title: 'Components/Hotkey capture',
  component: HotkeyCaptureField,
  tags: ['autodocs'],
  args: { label: 'Recording shortcut', value: 'Ctrl+Shift+R', disabled: false, onChange: fn() },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    disabled: { control: 'boolean' },
    validate: { control: false },
  },
  render: function Render(args: HotkeyCaptureFieldProps) {
    const [, updateArgs] = useArgs<HotkeyCaptureFieldProps>();
    return (
      <HotkeyCaptureField
        {...args}
        onChange={(value) => {
          args.onChange?.(value);
          updateArgs({ value });
        }}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        component:
          'Captures modifier/key chords, allows Tab traversal, clears and validates through caller policy. Native GlobalHotkeyService registration is simulated; browser/OS reserved shortcuts may not be delivered.',
      },
    },
  },
} satisfies Meta<typeof HotkeyCaptureField>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {};
export const Unassigned: Story = { args: { value: '' } };
export const Disabled: Story = { args: { disabled: true } };
