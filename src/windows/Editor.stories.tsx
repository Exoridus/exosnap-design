import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from './AppShell';

const meta = {
  title: 'Windows/Editor',
  component: AppShell,
  parameters: {
    desktop: true,
    docs: {
      description: {
        component:
          'ExoSnap 0.11 Editor. Native geometry and controls are reconstructed from EditPage.qml and its child components. Timeline, playback, selection, drag/trim, undo, track controls and export progress use deterministic local simulation. Synthetic Ridge Run media is original to this workbench; no media is recorded or encoded.',
      },
    },
  },
  args: { surface: 'edit', scenario: 'edit-default' },
  argTypes: {
    scenario: {
      control: 'select',
      options: [
        'edit-default',
        'edit-selected-clip',
        'edit-multitrack',
        'edit-missing-media',
        'edit-empty',
        'edit-project',
        'edit-media',
        'edit-mix',
        'edit-export',
        'edit-export-running',
        'edit-export-complete',
        'edit-crossfade-popup',
        'edit-transition-selected',
        'edit-source-relink-review',
      ],
    },
  },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Workspace: Story = {};
export const SelectedClipInspector: Story = { args: { scenario: 'edit-selected-clip' } };
export const Multitrack: Story = { args: { scenario: 'edit-multitrack' } };
export const MissingMedia: Story = { args: { scenario: 'edit-missing-media' } };
export const Empty: Story = { args: { scenario: 'edit-empty' } };
export const Project: Story = { args: { scenario: 'edit-project' } };
export const Media: Story = { args: { scenario: 'edit-media' } };
export const Mix: Story = { args: { scenario: 'edit-mix' } };
export const ExportOptions: Story = { args: { scenario: 'edit-export' } };
export const ExportRunning: Story = { args: { scenario: 'edit-export-running' } };
export const ExportComplete: Story = { args: { scenario: 'edit-export-complete' } };
export const CrossfadePopup: Story = { args: { scenario: 'edit-crossfade-popup' } };
export const TransitionSelected: Story = { args: { scenario: 'edit-transition-selected' } };
export const SourceRelinkReview: Story = { args: { scenario: 'edit-source-relink-review' } };
