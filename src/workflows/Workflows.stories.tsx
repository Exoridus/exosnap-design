import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from '../windows/AppShell';
const meta = {
  title: 'Workflows/Product sessions',
  component: AppShell,
  parameters: {
    desktop: true,
    docs: {
      description: {
        component:
          'Live product workflows built from the same reusable application. Recording: choose a source, record, pause/resume, stop, open the result in Editor. Editing: select/trim/move/split clips, undo/redo, configure and cancel a simulated export. Fault recovery: select a fallback device or recover the interrupted session. No real media recording or encoding occurs.',
      },
    },
  },
  args: { surface: 'record', scenario: 'ready' },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const RecordingSession: Story = {};
export const EditAndExport: Story = { args: { surface: 'edit', scenario: 'edit-default' } };
export const MissingAudioDevice: Story = { args: { scenario: 'audio-unavailable' } };
export const RecoverRecording: Story = { args: { scenario: 'recovery' } };
export const DiagnoseAndFilterLogs: Story = {
  args: { surface: 'diagnostics', scenario: 'degraded' },
};
