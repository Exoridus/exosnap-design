import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from './AppShell';
import { sourcePickerScenarios } from '../mocks/sourcePicker';
const meta = {
  title: 'Windows/Recorder',
  component: AppShell,
  parameters: { desktop: true },
  args: { surface: 'record', scenario: 'ready' },
  argTypes: {
    scenario: {
      control: 'select',
      options: [
        'ready',
        'no-source',
        'recording',
        'paused',
        'completed',
        'countdown',
        'preparing',
        'finalizing-stopping',
        'finalizing-saving',
        'recording-audio-degraded',
        'encoder-unavailable',
        'audio-unavailable',
        'output-unwritable',
        'recovery',
        ...sourcePickerScenarios,
        'crash-report',
        'crash-report-expanded',
        'whats-new-post-update',
      ],
    },
  },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {};
export const Active: Story = { args: { scenario: 'recording' } };
export const Paused: Story = { args: { scenario: 'paused' } };
export const Review: Story = { args: { scenario: 'completed' } };
export const NoSource: Story = { args: { scenario: 'no-source' } };
export const Preparing: Story = { args: { scenario: 'preparing' } };
export const Finalizing: Story = { args: { scenario: 'finalizing-stopping' } };
export const Saving: Story = { args: { scenario: 'finalizing-saving' } };
export const AudioDegraded: Story = { args: { scenario: 'recording-audio-degraded' } };
export const EncoderUnavailable: Story = { args: { scenario: 'encoder-unavailable' } };
export const Recovery: Story = { args: { scenario: 'recovery' } };
export const RecoveryMultiple: Story = { args: { scenario: 'recovery-multi' } };
export const SourceDisplays: Story = { args: { scenario: 'source-picker-screens' } };
export const SourceWindowsMany: Story = {
  args: { scenario: 'source-picker-windows-many-windows' },
};
export const SourceSearch: Story = { args: { scenario: 'source-picker-search-many-windows' } };
export const SourceFilters: Story = { args: { scenario: 'source-picker-filters-many-windows' } };
export const SourceRegion: Story = { args: { scenario: 'source-picker-region' } };
export const SourceNoTargets: Story = { args: { scenario: 'source-picker-no-targets' } };
export const CrashReport: Story = { args: { scenario: 'crash-report' } };
export const CrashReportExpanded: Story = { args: { scenario: 'crash-report-expanded' } };
export const RecordingError: Story = { args: { scenario: 'recording-error' } };
export const ReleaseNotes: Story = { args: { scenario: 'whats-new-post-update' } };
