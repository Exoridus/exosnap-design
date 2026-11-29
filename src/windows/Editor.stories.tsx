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
          'ExoSnap 0.11 Editor. Native geometry and controls are reconstructed from EditPage.qml and its child components. Timeline, playback, drag/trim, source import and review, project save/recovery, animation, gain envelopes, scoped ranges, track mix and export states use a retained deterministic simulation. Projects and media are fixture snapshots, not native file I/O. Synthetic Ridge Run media is original to this workbench; no media is recorded or encoded.',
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
        'edit-video-automation',
        'edit-gap',
        'edit-project-menu',
        'edit-project-discard',
        'edit-project-recovery',
        'edit-project-error',
        'edit-media-panel',
        'edit-panels-pinned',
        'edit-monitoring',
        'edit-volume-popup',
        'edit-export-review',
        'edit-export-failed',
        'edit-long-filename',
        'edit-folders-empty',
        'edit-folders-expanded',
        'edit-recordings',
        'edit-media-empty',
        'edit-audio-selected',
        'edit-audio-envelope',
        'edit-multiselection',
        'edit-range',
        'edit-loop',
        'edit-clip-fades',
        'edit-hard-cut-selected',
        'edit-gap-selected',
        'edit-tracks-collapsed',
        'edit-track-locked',
        'edit-track-solo',
        'edit-preview-opening',
        'edit-preview-buffering',
        'edit-preview-degraded',
        'edit-preview-failed',
        'edit-source-audio-choice',
        'source-supported-mix-monitoring',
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

export const VideoAutomation: Story = { args: { scenario: 'edit-video-automation' } };
export const Gap: Story = { args: { scenario: 'edit-gap' } };
export const ProjectMenu: Story = { args: { scenario: 'edit-project-menu' } };
export const ProjectDiscard: Story = { args: { scenario: 'edit-project-discard' } };
export const ProjectRecovery: Story = { args: { scenario: 'edit-project-recovery' } };
export const ProjectFailure: Story = { args: { scenario: 'edit-project-error' } };
export const MediaPanel: Story = { args: { scenario: 'edit-media-panel' } };
export const PanelsPinned: Story = { args: { scenario: 'edit-panels-pinned' } };
export const Monitoring: Story = { args: { scenario: 'edit-monitoring' } };
export const VolumePopup: Story = { args: { scenario: 'edit-volume-popup' } };
export const ExportReview: Story = { args: { scenario: 'edit-export-review' } };
export const ExportFailed: Story = { args: { scenario: 'edit-export-failed' } };
export const LongFilename: Story = { args: { scenario: 'edit-long-filename' } };
export const FoldersEmpty: Story = { args: { scenario: 'edit-folders-empty' } };
export const FoldersExpanded: Story = { args: { scenario: 'edit-folders-expanded' } };
export const Recordings: Story = { args: { scenario: 'edit-recordings' } };
export const MediaEmpty: Story = { args: { scenario: 'edit-media-empty' } };
export const AudioSelected: Story = { args: { scenario: 'edit-audio-selected' } };
export const AudioEnvelope: Story = { args: { scenario: 'edit-audio-envelope' } };
export const Multiselection: Story = { args: { scenario: 'edit-multiselection' } };
export const Range: Story = { args: { scenario: 'edit-range' } };
export const Loop: Story = { args: { scenario: 'edit-loop' } };
export const ClipFades: Story = { args: { scenario: 'edit-clip-fades' } };
export const HardCutSelected: Story = { args: { scenario: 'edit-hard-cut-selected' } };
export const GapSelected: Story = { args: { scenario: 'edit-gap-selected' } };
export const TracksCollapsed: Story = { args: { scenario: 'edit-tracks-collapsed' } };
export const TrackLocked: Story = { args: { scenario: 'edit-track-locked' } };
export const TrackSolo: Story = { args: { scenario: 'edit-track-solo' } };
export const PreviewOpening: Story = { args: { scenario: 'edit-preview-opening' } };
export const PreviewBuffering: Story = { args: { scenario: 'edit-preview-buffering' } };
export const PreviewDegraded: Story = { args: { scenario: 'edit-preview-degraded' } };
export const PreviewFailed: Story = { args: { scenario: 'edit-preview-failed' } };
export const SourceAudioChoice: Story = { args: { scenario: 'edit-source-audio-choice' } };
export const MixMonitoring: Story = { args: { scenario: 'source-supported-mix-monitoring' } };
