import type { Meta, StoryObj } from '@storybook/react-vite';
import { Auxiliary } from './auxiliary/AuxiliarySurface';
const meta = {
  title: 'Windows/Auxiliary',
  component: Auxiliary,
  parameters: { desktop: true, windowSize: [480, 300] },
  args: { surface: 'setup', scenario: 'ready' },
  argTypes: {
    surface: {
      control: 'select',
      options: [
        'setup',
        'updater',
        'region',
        'hud',
        'countdown',
        'notifications',
        'gamepad',
        'recovery',
        'crash-report',
        'recording-error',
        'whats-new',
        'quick-controls',
      ],
    },
  },
} satisfies Meta<typeof Auxiliary>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {};
export const SetupInstalling: Story = {
  args: { scenario: 'progress' },
  parameters: { windowSize: [480, 176] },
};
export const SetupChecking: Story = {
  args: { scenario: 'checking' },
  parameters: { windowSize: [480, 176] },
};
export const SetupManage: Story = { args: { scenario: 'manage' } };
export const SetupUninstall: Story = { args: { scenario: 'uninstall' } };
export const SetupDeleteData: Story = { args: { scenario: 'uninstall-data' } };
export const SetupProtected: Story = {
  args: { scenario: 'protected' },
  parameters: { windowSize: [480, 176] },
};
export const SetupSuccess: Story = {
  args: { scenario: 'success' },
  parameters: { windowSize: [480, 176] },
};
export const SetupReboot: Story = {
  args: { scenario: 'reboot' },
  parameters: { windowSize: [480, 176] },
};
export const SetupFailure: Story = {
  args: { scenario: 'failure' },
  parameters: { windowSize: [480, 176] },
};
export const SetupRemoved: Story = {
  args: { scenario: 'removed' },
  parameters: { windowSize: [480, 176] },
};
export const SetupCancelled: Story = {
  args: { scenario: 'cancelled' },
  parameters: { windowSize: [480, 176] },
};
export const Updater: Story = {
  args: { surface: 'updater', scenario: 'download' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterFailed: Story = {
  args: { surface: 'updater', scenario: 'amber' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterIdle: Story = {
  args: { surface: 'updater', scenario: 'idle' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterAvailable: Story = {
  args: { surface: 'updater', scenario: 'available' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterReady: Story = {
  args: { surface: 'updater', scenario: 'ready' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterInstalling: Story = {
  args: { surface: 'updater', scenario: 'progress' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterVerifying: Story = {
  args: { surface: 'updater', scenario: 'verifying' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterSuccess: Story = {
  args: { surface: 'updater', scenario: 'success' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterReboot: Story = {
  args: { surface: 'updater', scenario: 'reboot' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterUnconfirmed: Story = {
  args: { surface: 'updater', scenario: 'unknown' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterRepair: Story = {
  args: { surface: 'updater', scenario: 'repair' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterRepairFailed: Story = {
  args: { surface: 'updater', scenario: 'repair-failed' },
  parameters: { windowSize: [480, 176] },
};
export const UpdaterLong: Story = {
  args: { surface: 'updater', scenario: 'long' },
  parameters: { windowSize: [480, 176] },
};
export const RegionSelection: Story = {
  name: 'Region Selection · Drawn',
  args: { surface: 'region', scenario: 'region-selection-drawn' },
  parameters: { windowSize: [1280, 800] },
};
export const RegionSelectionEmpty: Story = {
  args: { surface: 'region', scenario: 'region-selection-empty' },
  parameters: { windowSize: [1280, 800] },
};
export const RegionSelectionLocked: Story = {
  args: { surface: 'region', scenario: 'region-selection-locked' },
  parameters: { windowSize: [1280, 800] },
};
export const RecordingHud: Story = {
  args: { surface: 'hud', scenario: 'hud-recording' },
  parameters: { windowSize: [301, 80] },
};
export const RecordingHudPaused: Story = {
  args: { surface: 'hud', scenario: 'hud-paused' },
  parameters: { windowSize: [301, 80] },
};
export const RecordingHudDiagnostics: Story = {
  args: { surface: 'hud', scenario: 'hud-diagnostics-technical' },
  parameters: { windowSize: [577, 80] },
};
export const QuickControls: Story = {
  args: { surface: 'quick-controls' },
  parameters: { windowSize: [860, 400] },
};
export const Countdown: Story = {
  args: { surface: 'countdown', scenario: 'hud-countdown' },
  parameters: { windowSize: [160, 160] },
};
export const Notifications: Story = {
  name: 'Notice samples',
  args: { surface: 'notifications' },
  parameters: {
    windowSize: [860, 600],
    docs: {
      description: {
        story:
          'Generic shared Notice compositions. The source-backed notification bell and retained history are available under Windows/Notifications.',
      },
    },
  },
};
export const SyntheticGamepad: Story = {
  args: { surface: 'gamepad' },
  parameters: { windowSize: [860, 500] },
};
export const Recovery: Story = {
  args: { surface: 'recovery' },
  parameters: { windowSize: [860, 700] },
};
export const RecoveryMultiple: Story = {
  args: { surface: 'recovery', scenario: 'recovery-multi' },
  parameters: { windowSize: [860, 700] },
};
export const CrashReport: Story = {
  args: { surface: 'crash-report', scenario: 'crash-report' },
  parameters: { windowSize: [860, 700] },
};
export const CrashReportExpanded: Story = {
  args: { surface: 'crash-report', scenario: 'crash-report-expanded' },
  parameters: { windowSize: [860, 700] },
};
export const CrashReportRemember: Story = {
  args: { surface: 'crash-report', scenario: 'crash-report-remember' },
  parameters: { windowSize: [860, 700] },
};
export const CrashReportNoDump: Story = {
  args: { surface: 'crash-report', scenario: 'crash-report-no-dump' },
  parameters: { windowSize: [860, 700] },
};
export const CrashReportRecording: Story = {
  args: { surface: 'crash-report', scenario: 'crash-report-recording' },
  parameters: { windowSize: [860, 700] },
};
export const RecordingError: Story = {
  args: { surface: 'recording-error', scenario: 'recording-error' },
  parameters: { windowSize: [860, 700] },
};
export const WhatsNew: Story = {
  args: { surface: 'whats-new', scenario: 'whats-new' },
  parameters: { windowSize: [860, 700] },
};
export const WhatsNewPostUpdate: Story = {
  args: { surface: 'whats-new', scenario: 'whats-new-post-update' },
  parameters: { windowSize: [860, 700] },
};
