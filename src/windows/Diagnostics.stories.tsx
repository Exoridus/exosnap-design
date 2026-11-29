import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from './AppShell';
import { DIAGNOSTICS_SCENARIOS } from './diagnostics/fixtures';

const meta = {
  title: 'Windows/Diagnostics',
  component: AppShell,
  parameters: {
    desktop: true,
    windowSize: [1280, 800],
    docs: {
      description: {
        component:
          'Released ExoSnap DiagnosticsPage.qml and DiagnosticsWorkspace.qml reconstructed as a deterministic fixture. Idle readiness, active and paused pipelines, In-depth runtime cards, explicit provider availability, retained session evidence, audio resources and reference disclosures are interactive. Hardware selection inspects the fixture adapter without changing the active encoder. No telemetry, device scan, privileged trace, native repair or system probe is performed.',
      },
    },
  },
  args: { surface: 'diagnostics', scenario: 'diagnostics-healthy' },
  argTypes: { scenario: { control: 'select', options: [...DIAGNOSTICS_SCENARIOS] } },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Readiness: Story = {};
export const Expanded: Story = { args: { scenario: 'diagnostics-healthy-expanded' } };
export const FullCollapsed: Story = {
  args: { scenario: 'diagnostics-full-collapsed' },
  parameters: { windowSize: [1280, 900] },
};
export const FullExpanded: Story = {
  args: { scenario: 'diagnostics-full-expanded' },
  parameters: { windowSize: [1280, 2400] },
};
export const IssuesCollapsed: Story = { args: { scenario: 'diagnostics-issues-collapsed' } };
export const IssuesExpanded: Story = { args: { scenario: 'diagnostics-issues-expanded' } };
export const RecordingHealthy: Story = { args: { scenario: 'diagnostics-live-healthy-collapsed' } };
export const RecordingHealthyExpanded: Story = {
  args: { scenario: 'diagnostics-live-healthy-expanded' },
};
export const RecordingDegraded: Story = {
  args: { scenario: 'diagnostics-live-degraded-collapsed' },
};
export const RecordingDegradedExpanded: Story = {
  args: { scenario: 'diagnostics-live-degraded-expanded' },
};
export const InDepth: Story = { args: { scenario: 'diagnostics-live-in-depth-collapsed' } };
export const InDepthExpanded: Story = { args: { scenario: 'diagnostics-live-in-depth-expanded' } };
export const Paused: Story = { args: { scenario: 'diagnostics-live-paused-collapsed' } };
export const PausedExpanded: Story = { args: { scenario: 'diagnostics-live-paused-expanded' } };
export const AfterStop: Story = { args: { scenario: 'diagnostics-live-after-stop-collapsed' } };
export const AfterStopExpanded: Story = {
  args: { scenario: 'diagnostics-live-after-stop-expanded' },
};
export const UnelevatedOptIn: Story = {
  args: { scenario: 'diagnostics-live-opt-in-unelevated-collapsed' },
};
export const UnelevatedOptInExpanded: Story = {
  args: { scenario: 'diagnostics-live-opt-in-unelevated-expanded' },
};
export const ProviderWaitingForData: Story = {
  args: { scenario: 'diagnostics-live-present-no-data-collapsed' },
};
export const ProviderWaitingForDataExpanded: Story = {
  args: { scenario: 'diagnostics-live-present-no-data-expanded' },
};
export const Hardware: Story = { args: { scenario: 'diagnostics-device' } };
export const HardwareEmpty: Story = { args: { scenario: 'diagnostics-device-empty' } };
export const HardwareUnprobed: Story = { args: { scenario: 'diagnostics-device-unprobed' } };
export const SelfTestNotRun: Story = { args: { scenario: 'diagnostics-unchecked' } };
export const AudioResources: Story = { args: { scenario: 'diagnostics-resources' } };
export const LogsWorkspace: Story = { args: { scenario: 'diagnostics-logs' } };
