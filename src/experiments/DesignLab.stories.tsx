import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from '../windows/AppShell';
import { CompositionWorkshop } from './CompositionWorkshop';

/** A distinct story namespace gives experiments their own draft and named saves. */
const meta = {
  title: 'Design Lab/Compositions',
  component: AppShell,
  parameters: {
    desktop: true,
    docs: {
      description: {
        component:
          'A separate authoring workspace for future design experiments. The initial application uses the qualified source baseline. Choose Edit design, select a semantic layer, adjust layout or tokens, and save a named experiment. Drafts here do not overwrite Windows stories. No speculative changes are applied to the native product.',
      },
    },
  },
  args: { surface: 'record', scenario: 'ready' },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const RecorderStudy: Story = {};
export const EditorStudy: Story = { args: { surface: 'edit', scenario: 'edit-default' } };
export const SettingsStudy: Story = {
  args: { surface: 'settings', scenario: 'settings-standard' },
};

export const Workshop: Story = { render: () => <CompositionWorkshop /> };
