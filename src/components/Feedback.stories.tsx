import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Badge, Button, Notice, Progress, StatusPill, type StatusTone } from './index';
import { eventArg, familyParameters, Playground, sourceParameters } from './playgroundShared';

const tones: StatusTone[] = ['neutral', 'accent', 'success', 'warning', 'error'];
const meta = {
  title: 'Components/Feedback',
  tags: ['autodocs'],
  parameters: familyParameters('Semantic status, inline feedback and bounded progress indicators.'),
} satisfies Meta;
export default meta;

type BadgeArgs = Omit<ComponentProps<typeof Badge>, 'children'> & { children: string };
export const Label: StoryObj<BadgeArgs> = {
  name: 'Badge',
  args: { children: 'AV1', tone: 'accent', dot: false },
  argTypes: {
    children: {
      control: 'text',
      description: 'Plain text for this playground; the shared Badge accepts ReactNode.',
    },
    tone: { control: 'select', options: tones },
    dot: { control: 'boolean' },
  },
  parameters: sourceParameters(
    ['ExoBadge.qml'],
    'Badge content, semantic tone and optional dot. The text control intentionally supplies plain content rather than arbitrary JSX.',
  ),
  render: function Render(args) {
    return (
      <Playground
        title="Badge"
        description="Compare semantic tones, text length and the optional status dot through Controls."
        sources={['ExoBadge.qml']}
        states={tones.map((tone) => ({ label: tone, content: <Badge {...args} tone={tone} /> }))}
      >
        <div className="component-row-wrap">
          <Badge {...args} />
        </div>
      </Playground>
    );
  },
};

type StatusArgs = Omit<ComponentProps<typeof StatusPill>, 'children' | 'dot'> & {
  children: string;
};
export const Status: StoryObj<StatusArgs> = {
  name: 'Status pill',
  args: { children: 'Ready', tone: 'success' },
  argTypes: { children: { control: 'text' }, tone: { control: 'select', options: tones } },
  parameters: sourceParameters(
    ['ExoStatusPill.qml'],
    'Status pill composes the shared Badge with a permanent dot. Controls expose only its actual text and tone contract.',
  ),
  render: function Render(args) {
    return (
      <Playground
        title="Status pill"
        description="Status pills keep a dot and a semantic tone. Explore labels from ready to warning and failure states."
        sources={['ExoStatusPill.qml']}
        states={tones.map((tone) => ({
          label: tone,
          content: <StatusPill {...args} tone={tone} />,
        }))}
      >
        <div className="component-row-wrap">
          <StatusPill {...args} />
        </div>
      </Playground>
    );
  },
};

type NoticeArgs = Omit<ComponentProps<typeof Notice>, 'children' | 'onClose'> & {
  children: string;
  dismissible: boolean;
  visible: boolean;
  onClose: () => void;
};
export const InlineNotice: StoryObj<NoticeArgs> = {
  name: 'Notice',
  args: {
    title: 'Low disk space',
    children: 'Choose another output folder or free some space.',
    tone: 'warning',
    dismissible: true,
    visible: true,
    onClose: fn<NoticeArgs['onClose']>(),
  },
  argTypes: {
    title: { control: 'text' },
    children: { control: 'text' },
    tone: { control: 'select', options: tones },
    dismissible: {
      control: 'boolean',
      description: 'Story adapter: passes onClose to the shared Notice when enabled.',
    },
    visible: {
      control: 'boolean',
      description: 'Story adapter: mounts the notice and updates when dismissed.',
    },
    onClose: eventArg,
  },
  parameters: sourceParameters(
    ['ExoNotice.qml'],
    'Notice uses alert semantics for errors and status semantics otherwise. The visible and dismissible args are explicit story adapters around the shared onClose prop.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<NoticeArgs>();
    const { visible, dismissible, onClose, ...noticeProps } = args;
    return (
      <Playground
        title="Inline notice"
        description="Edit notice content and semantic tone, then dismiss and restore it through the same visible arg."
        sources={['ExoNotice.qml']}
        states={(['neutral', 'success', 'warning', 'error'] as const).map((tone) => ({
          label: tone,
          content: <Notice {...noticeProps} tone={tone} />,
        }))}
      >
        {visible ? (
          <Notice
            {...noticeProps}
            onClose={
              dismissible
                ? () => {
                    onClose();
                    updateArgs({ visible: false });
                  }
                : undefined
            }
          />
        ) : (
          <Button onClick={() => updateArgs({ visible: true })}>Show notice</Button>
        )}
      </Playground>
    );
  },
};

type ProgressArgs = ComponentProps<typeof Progress>;
export const ProgressBar: StoryObj<ProgressArgs> = {
  name: 'Progress',
  args: { label: 'Saving recording', value: 42, indeterminate: false },
  argTypes: {
    label: { control: 'text' },
    value: { control: { type: 'range', min: 0, max: 100, step: 1 } },
    indeterminate: { control: 'boolean' },
  },
  parameters: sourceParameters(
    ['ExoProgressBar.qml'],
    'Six-pixel progress indicator with a 120 ms transition. Indeterminate mode omits aria-valuenow. Advance/reset are story controls, not extra component props.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<ProgressArgs>();
    return (
      <Playground
        title="Progress"
        description="Control determinate completion or switch to indeterminate motion. The bar and accessibility values use the real component props."
        sources={['ExoProgressBar.qml']}
        states={[
          { label: 'Empty', content: <Progress {...args} value={0} indeterminate={false} /> },
          {
            label: 'In progress',
            content: <Progress {...args} value={42} indeterminate={false} />,
          },
          { label: 'Complete', content: <Progress {...args} value={100} indeterminate={false} /> },
          { label: 'Indeterminate', content: <Progress {...args} indeterminate /> },
        ]}
      >
        <Progress {...args} />
        <div className="component-row-wrap">
          <Button
            size="compact"
            onClick={() => updateArgs({ value: Math.min(100, args.value + 10) })}
          >
            Advance 10%
          </Button>
          <Button size="compact" quiet onClick={() => updateArgs({ value: 0 })}>
            Reset progress
          </Button>
        </div>
      </Playground>
    );
  },
};
