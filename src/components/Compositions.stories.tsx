import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Button, Card as SharedCard, ConfirmDialog, Menu as SharedMenu } from './index';
import { eventArg, familyParameters, Playground, sourceParameters } from './playgroundShared';

const meta = {
  title: 'Components/Compositions',
  tags: ['autodocs'],
  parameters: familyParameters(
    'Cards, confirmations and portal menus composed from the shared primitives.',
  ),
} satisfies Meta;
export default meta;

type CardArgs = Pick<ComponentProps<typeof SharedCard>, 'title' | 'subtitle'> & {
  body: string;
  showAction: boolean;
  actionLabel: string;
  onAction: () => void;
};
export const Card: StoryObj<CardArgs> = {
  args: {
    title: 'Recording settings',
    subtitle: 'Output and capture preferences',
    body: 'Reusable card content inherits the native surface, typography and spacing tokens.',
    showAction: true,
    actionLabel: 'Reset',
    onAction: fn<CardArgs['onAction']>(),
  },
  argTypes: {
    title: { control: 'text' },
    subtitle: { control: 'text' },
    body: { control: 'text', description: 'Story adapter for plain-text children.' },
    showAction: { control: 'boolean', description: 'Story adapter for the ReactNode action slot.' },
    actionLabel: { control: 'text', if: { arg: 'showAction' } },
    onAction: eventArg,
  },
  parameters: sourceParameters(
    ['ExoCard.qml', 'ExoButton.qml'],
    'Title, subtitle, content and an optional real Button in the action slot. Plain-text controls are explicit adapters for ReactNode content. Native attention pulse and exact title measurements remain unported.',
  ),
  render: function Render(args) {
    return (
      <Playground
        title="Card"
        description="Change the card header, body and action slot through serializable text and boolean Controls."
        sources={['ExoCard.qml', 'ExoButton.qml']}
        states={[
          {
            label: 'Title and body',
            content: <SharedCard title={args.title}>{args.body}</SharedCard>,
          },
          {
            label: 'Subtitle',
            content: (
              <SharedCard title={args.title} subtitle={args.subtitle}>
                {args.body}
              </SharedCard>
            ),
          },
          { label: 'Content only', content: <SharedCard>{args.body}</SharedCard> },
        ]}
      >
        <SharedCard
          title={args.title}
          subtitle={args.subtitle}
          action={
            args.showAction ? (
              <Button size="compact" quiet onClick={args.onAction}>
                {args.actionLabel}
              </Button>
            ) : undefined
          }
        >
          <p className="catalog-prose">{args.body}</p>
        </SharedCard>
      </Playground>
    );
  },
};

type ConfirmationArgs = Omit<ComponentProps<typeof ConfirmDialog>, 'children'> & {
  children: string;
};
export const Confirmation: StoryObj<ConfirmationArgs> = {
  args: {
    open: false,
    title: 'Delete this fixture?',
    children: 'This confirmation changes local story state only.',
    destructive: true,
    onClose: fn<ConfirmationArgs['onClose']>(),
    onConfirm: fn<ConfirmationArgs['onConfirm']>(),
  },
  argTypes: {
    open: { control: 'boolean' },
    title: { control: 'text' },
    children: { control: 'text' },
    destructive: { control: 'boolean' },
    onClose: eventArg,
    onConfirm: eventArg,
  },
  parameters: sourceParameters(
    ['ExoConfirmDialog.qml', 'ExoOverlayCard.qml'],
    'Confirmation starts on Cancel, contains focus, handles Escape and restores the invoker. Both dismissal and confirmation update open. The current 520 px browser composition differs from native 420 px sizing.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<ConfirmationArgs>();
    return (
      <Playground
        title="Confirmation dialog"
        description="Open the real confirmation, change its content and destructive intent, then confirm or cancel. The open arg follows the interaction."
        sources={['ExoConfirmDialog.qml', 'ExoOverlayCard.qml']}
        notes="Cancel starts focused. Native minimum width, footer measurements and desktop modal ownership remain different."
      >
        <div className="component-demo-stage">
          <Button onClick={() => updateArgs({ open: true })}>Open confirmation</Button>
          <ConfirmDialog
            {...args}
            onClose={() => {
              args.onClose();
              updateArgs({ open: false });
            }}
            onConfirm={() => {
              args.onConfirm();
              updateArgs({ open: false });
            }}
          />
        </div>
      </Playground>
    );
  },
};

type MenuProps = ComponentProps<typeof SharedMenu>;
type MenuArgs = Pick<MenuProps, 'label'> & {
  exportDisabled: boolean;
  destructiveDelete: boolean;
  lastAction: string;
  onAction: (action: string) => void;
};
export const Menu: StoryObj<MenuArgs> = {
  args: {
    label: 'Preset actions',
    exportDisabled: false,
    destructiveDelete: true,
    lastAction: 'No action yet',
    onAction: fn<MenuArgs['onAction']>(),
  },
  argTypes: {
    label: { control: 'text' },
    exportDisabled: {
      control: 'boolean',
      description: 'Story adapter for the export item disabled property.',
    },
    destructiveDelete: {
      control: 'boolean',
      description: 'Story adapter for the delete item destructive property.',
    },
    onAction: eventArg,
    lastAction: { control: false, table: { disable: true } },
  },
  parameters: sourceParameters(
    ['ExoMenu.qml', 'ExoMenuItem.qml'],
    'Typed item callbacks, disabled and destructive flags. This adapter exposes serializable item settings instead of JSON functions. Portal placement and keyboard entry are shared with the actual Editor.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<MenuArgs>();
    const action = (name: string) => {
      args.onAction(name);
      updateArgs({ lastAction: name });
    };
    const items: MenuProps['items'] = [
      { label: 'Duplicate preset', icon: 'copy', onClick: () => action('Duplicate preset') },
      {
        label: 'Export preset',
        icon: 'send',
        disabled: args.exportDisabled,
        onClick: () => action('Export preset'),
      },
      {
        label: 'Delete preset',
        destructive: args.destructiveDelete,
        onClick: () => action('Delete preset'),
      },
    ];
    return (
      <Playground
        title="Menu"
        description="Configure available and destructive actions, then open the overflow menu by pointer or arrow key."
        sources={['ExoMenu.qml', 'ExoMenuItem.qml']}
        notes="Arrow keys, Home/End, Escape and return focus are supported. Native submenus and type-ahead remain unported."
      >
        <div className="component-row-wrap">
          <span>Recording preset</span>
          <SharedMenu label={args.label} items={items} />
        </div>
        <p className="component-readout" role="status">
          {args.lastAction}
        </p>
      </Playground>
    );
  },
};
