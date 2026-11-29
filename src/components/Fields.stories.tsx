import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { NumberField, SearchField, Select, TextField as SharedTextField } from './index';
import { eventArg, familyParameters, Playground, sourceParameters } from './playgroundShared';

const meta = {
  title: 'Components/Fields',
  tags: ['autodocs'],
  parameters: familyParameters('Text, search, bounded numbers and native browser selects.'),
} satisfies Meta;
export default meta;

type TextArgs = ComponentProps<typeof SharedTextField>;
export const TextField: StoryObj<TextArgs> = {
  name: 'Text field',
  args: {
    label: 'Preset name',
    value: 'Recording preset',
    placeholder: 'Name this preset',
    disabled: false,
    error: '',
    type: 'text',
    onChange: fn<TextArgs['onChange']>(),
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    error: {
      control: 'text',
      description: 'Nonempty text sets aria-invalid and renders associated feedback.',
    },
    type: { control: 'select', options: ['text', 'email', 'password', 'url'] },
    onChange: eventArg,
    className: { control: false, table: { disable: true } },
  },
  parameters: sourceParameters(
    ['ExoTextField.qml', 'ExoFieldErrorMark.qml'],
    'Immediate controlled editing with associated labels and errors. Native draft ownership and deferred editingFinished commits are not ported.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<TextArgs>();
    const onChange: TextArgs['onChange'] = (value) => {
      args.onChange(value);
      updateArgs({ value });
    };
    return (
      <Playground
        title="Text field"
        description="Edit the value, label, input type and validation message through Controls or the input itself."
        sources={['ExoTextField.qml', 'ExoFieldErrorMark.qml']}
        notes="Browser updates are immediate. Native focused-draft ownership and commit timing remain different."
        states={[
          { label: 'Default', content: <SharedTextField {...args} error="" disabled={false} /> },
          {
            label: 'Validation error',
            content: <SharedTextField {...args} error="Enter a preset name." disabled={false} />,
          },
          { label: 'Disabled', content: <SharedTextField {...args} error="" disabled /> },
        ]}
      >
        <SharedTextField {...args} onChange={onChange} />
      </Playground>
    );
  },
};

type SearchArgs = ComponentProps<typeof SearchField>;
export const Search: StoryObj<SearchArgs> = {
  args: {
    label: 'Search recordings',
    value: 'Ridge',
    placeholder: 'Find a recording',
    disabled: false,
    onChange: fn<SearchArgs['onChange']>(),
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    onChange: eventArg,
    type: { control: false, table: { disable: true } },
    className: { control: false, table: { disable: true } },
    error: { control: 'text' },
  },
  parameters: sourceParameters(
    ['ExoSearchField.qml'],
    'Compact 30 px search field. Clear resets the value arg and restores focus; its accessible label follows the global locale.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<SearchArgs>();
    return (
      <Playground
        title="Search field"
        description="Search, clear and disabled states share one controlled value. The clear action returns focus to the input."
        sources={['ExoSearchField.qml']}
        states={[
          { label: 'Empty', content: <SearchField {...args} value="" disabled={false} /> },
          {
            label: 'Query and clear',
            content: <SearchField {...args} value="Ridge" disabled={false} />,
          },
          { label: 'Disabled', content: <SearchField {...args} value="Ridge" disabled /> },
        ]}
      >
        <SearchField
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

type NumberArgs = ComponentProps<typeof NumberField>;
export const Number: StoryObj<NumberArgs> = {
  name: 'Number field',
  args: {
    label: 'Audio bitrate',
    value: 160,
    min: 32,
    max: 512,
    step: 16,
    suffix: 'kbps',
    disabled: false,
    errorText: '',
    style: {},
    onChange: fn<NumberArgs['onChange']>(),
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'number' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: { type: 'number', min: 0.001 } },
    suffix: { control: 'text' },
    disabled: { control: 'boolean' },
    errorText: { control: 'text' },
    style: {
      control: 'object',
      description:
        'Existing styles apply to the input. A custom input height also sizes its surrounding field and steppers.',
    },
    onChange: eventArg,
    onDraftChange: { control: false, table: { disable: true } },
  },
  parameters: sourceParameters(
    ['ExoNumberField.qml'],
    'A focused numeric draft commits once on Enter or blur. Invalid or out-of-range edits restore the latest canonical value; Escape cancels. Stacked 30 px steppers and Up/Down apply bounded fractional steps, while Home/End select finite bounds. External Controls remain canonical without erasing an active draft.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<NumberArgs>();
    return (
      <Playground
        title="Number field"
        description="Edit bounds, fractional step, suffix, validation and disabled state. Typed drafts update Controls only when committed; pointer and keyboard stepping update the same canonical number."
        sources={['ExoNumberField.qml']}
        notes="Keep min ≤ value ≤ max and step positive. Standard decimal notation uses a dot and accepts the Unicode minus sign. Native locale grouping/decimal formatting, configured decimal-place limits, reset menus and press-and-hold repetition remain outside this adapter."
        states={[
          { label: 'Enabled', content: <NumberField {...args} disabled={false} /> },
          { label: 'Disabled', content: <NumberField {...args} disabled /> },
          {
            label: 'Validation',
            content: (
              <NumberField {...args} disabled={false} errorText="Choose a supported bitrate." />
            ),
          },
        ]}
      >
        <NumberField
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

type SelectArgs = ComponentProps<typeof Select>;
export const SelectionMenu: StoryObj<SelectArgs> = {
  name: 'Select',
  args: {
    label: 'Container',
    value: 'mkv',
    options: [
      { value: 'mkv', label: 'Matroska · MKV' },
      { value: 'mp4', label: 'MPEG-4 · MP4' },
      { value: 'mov', label: 'QuickTime · MOV' },
    ],
    disabled: false,
    onChange: fn<SelectArgs['onChange']>(),
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'select', options: ['mkv', 'mp4', 'mov'] },
    options: {
      control: false,
      description:
        'Typed, stable format options for this fixture. Options are rendered by the shared Select.',
    },
    disabled: { control: 'boolean' },
    onChange: eventArg,
  },
  parameters: sourceParameters(
    ['ExoSelect.qml'],
    'Browser-native select with typed value/label options. Native rich option detail rows, popup sizing and unavailable-value presentation remain unported.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<SelectArgs>();
    return (
      <Playground
        title="Select"
        description="Choose a container in Controls or the native browser menu. Both surfaces share the selected value."
        sources={['ExoSelect.qml']}
        notes="Popup appearance is supplied by the browser and operating system. Native Qt option details and popup measurements differ."
        states={[
          { label: 'Enabled', content: <Select {...args} disabled={false} /> },
          { label: 'Disabled', content: <Select {...args} disabled /> },
        ]}
      >
        <Select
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
