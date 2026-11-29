import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Checkbox, SegmentedControl, Slider, Switch as SharedSwitch } from './index';
import { eventArg, familyParameters, Playground, sourceParameters } from './playgroundShared';

const meta = {
  title: 'Components/Selection',
  tags: ['autodocs'],
  parameters: familyParameters('Boolean, mixed, bounded-value and exclusive selection controls.'),
} satisfies Meta;
export default meta;

type SwitchArgs = ComponentProps<typeof SharedSwitch>;
export const Switch: StoryObj<SwitchArgs> = {
  args: {
    label: 'Capture cursor',
    checked: true,
    disabled: false,
    onChange: fn<SwitchArgs['onChange']>(),
  },
  argTypes: {
    label: { control: 'text' },
    checked: { control: 'boolean' },
    disabled: { control: 'boolean' },
    onChange: eventArg,
  },
  parameters: sourceParameters(
    ['ExoSwitch.qml'],
    '44 × 24 switch with an 18 px thumb and 90 ms motion. Pointer, Space and Enter update checked; disabled switches remain inactive. Browser focus drawing differs from Qt.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<SwitchArgs>();
    return (
      <Playground
        title="Switch"
        description="Toggle checked and disabled in Controls, or activate the live switch with pointer, Space or Enter."
        sources={['ExoSwitch.qml']}
        states={[
          { label: 'Off', content: <SharedSwitch {...args} checked={false} disabled={false} /> },
          { label: 'On', content: <SharedSwitch {...args} checked disabled={false} /> },
          { label: 'Disabled off', content: <SharedSwitch {...args} checked={false} disabled /> },
          { label: 'Disabled on', content: <SharedSwitch {...args} checked disabled /> },
        ]}
      >
        <SharedSwitch
          {...args}
          onChange={(checked) => {
            args.onChange(checked);
            updateArgs({ checked });
          }}
        />
      </Playground>
    );
  },
};

type CheckboxArgs = ComponentProps<typeof Checkbox>;
export const Check: StoryObj<CheckboxArgs> = {
  name: 'Checkbox',
  args: {
    label: 'Include audio tracks',
    checked: false,
    indeterminate: true,
    disabled: false,
    state: 'default',
    onChange: fn<CheckboxArgs['onChange']>(),
  },
  argTypes: {
    label: { control: 'text' },
    checked: { control: 'boolean' },
    indeterminate: { control: 'boolean' },
    disabled: { control: 'boolean' },
    state: {
      control: 'inline-radio',
      options: ['default', 'hover', 'focused'],
      description:
        'Presentation only; does not focus or toggle the input. Disabled takes precedence.',
    },
    onChange: eventArg,
  },
  parameters: sourceParameters(
    ['ExoCheckBox.qml'],
    'Native 18 px indicator inside a minimum 24 px label target, 4 px indicator radius and whole-label focus border. The original check path uses a 12 px box and 2 px stroke. Native disabled and hover colors follow live tokens. The separate mixed dash is a web extension; this fixture clears indeterminate after a user selection. Qt font metrics and rasterization remain visually unqualified.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<CheckboxArgs>();
    return (
      <Playground
        title="Checkbox"
        description="Explore checked, mixed and disabled states. Selecting the live checkbox clears mixed state and updates both args."
        sources={['ExoCheckBox.qml']}
        notes="The native QML specifies checked and unchecked drawing. The mixed dash preserves this web component's existing indeterminate API."
        states={[
          {
            label: 'Unchecked',
            content: <Checkbox {...args} checked={false} indeterminate={false} disabled={false} />,
          },
          {
            label: 'Checked',
            content: <Checkbox {...args} checked indeterminate={false} disabled={false} />,
          },
          {
            label: 'Mixed',
            content: <Checkbox {...args} checked={false} indeterminate disabled={false} />,
          },
          {
            label: 'Disabled on',
            content: <Checkbox {...args} checked indeterminate={false} disabled />,
          },
          {
            label: 'Disabled off',
            content: <Checkbox {...args} checked={false} indeterminate={false} disabled />,
          },
          {
            label: 'Disabled mixed',
            content: <Checkbox {...args} checked={false} indeterminate disabled />,
          },
          {
            label: 'Hover',
            content: (
              <Checkbox {...args} checked indeterminate={false} disabled={false} state="hover" />
            ),
          },
          {
            label: 'Focused',
            content: (
              <Checkbox {...args} checked indeterminate={false} disabled={false} state="focused" />
            ),
          },
        ]}
      >
        <Checkbox
          {...args}
          onChange={(checked) => {
            args.onChange(checked);
            updateArgs({ checked, indeterminate: false });
          }}
        />
      </Playground>
    );
  },
};

type SliderArgs = ComponentProps<typeof Slider>;
export const Range: StoryObj<SliderArgs> = {
  name: 'Slider',
  args: {
    label: 'Quality',
    value: 75,
    min: 0,
    max: 100,
    step: 1,
    disabled: false,
    state: 'default',
    onChange: fn<SliderArgs['onChange']>(),
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'number' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: { type: 'number', min: 0.1 } },
    disabled: { control: 'boolean' },
    state: {
      control: 'inline-radio',
      options: ['default', 'hover', 'pressed', 'focused'],
      description:
        'Presentation only; does not focus or move the input. Disabled takes precedence.',
    },
    onChange: eventArg,
  },
  parameters: sourceParameters(
    ['ExoSlider.qml'],
    'Real HTML range input with source-backed 30 px height, inherited 6 px inset, 4 px track and 16 px thumb. Native hover, pressed, focus and disabled colors follow live tokens. Arrows step and Home/End select bounds. Keep min ≤ value ≤ max and step positive. Browser event timing, font metrics and rasterization remain different from Qt.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<SliderArgs>();
    return (
      <Playground
        title="Slider"
        description="Change a bounded value with Controls, pointer dragging or native range keys."
        sources={['ExoSlider.qml']}
        notes="Keep min ≤ value ≤ max and step positive. Track and thumb drawing follow ExoSlider; the labeled value readout is a web composition. The browser retains pointer, keyboard and change-event semantics."
        states={[
          {
            label: 'Minimum',
            content: <Slider {...args} value={args.min ?? 0} disabled={false} />,
          },
          { label: 'Current value', content: <Slider {...args} disabled={false} /> },
          {
            label: 'Maximum',
            content: <Slider {...args} value={args.max ?? 100} disabled={false} />,
          },
          { label: 'Disabled', content: <Slider {...args} disabled /> },
          { label: 'Hover', content: <Slider {...args} disabled={false} state="hover" /> },
          { label: 'Pressed', content: <Slider {...args} disabled={false} state="pressed" /> },
          { label: 'Focused', content: <Slider {...args} disabled={false} state="focused" /> },
        ]}
      >
        <Slider
          {...args}
          onChange={(value) => {
            args.onChange(value);
            updateArgs({ value });
          }}
        />
      </Playground>
    );
  },
};

type SegmentedArgs = ComponentProps<typeof SegmentedControl>;
export const Segmented: StoryObj<SegmentedArgs> = {
  args: {
    label: 'Capture source type',
    value: 'display',
    options: [
      { value: 'display', label: 'Display', icon: 'display' },
      { value: 'window', label: 'Window', icon: 'app-window' },
      { value: 'region', label: 'Region', icon: 'region' },
    ],
    onChange: fn<SegmentedArgs['onChange']>(),
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'inline-radio', options: ['display', 'window', 'region'] },
    options: {
      control: false,
      description: 'Typed source options retain stable values and original glyphs.',
    },
    onChange: eventArg,
  },
  parameters: sourceParameters(
    ['ExoSegmentedControl.qml'],
    'Exclusive radio-group semantics with one Tab entry, four arrow keys and Home/End. There is no disabled prop in the current shared implementation.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<SegmentedArgs>();
    return (
      <Playground
        title="Segmented control"
        description="Select a source type in Controls or use arrow keys within the exclusive selection group."
        sources={['ExoSegmentedControl.qml']}
        states={args.options.map((option) => ({
          label: option.label,
          content: <SegmentedControl {...args} value={option.value} />,
        }))}
      >
        <SegmentedControl
          {...args}
          onChange={(value) => {
            args.onChange(value);
            updateArgs({ value });
          }}
        />
      </Playground>
    );
  },
};
