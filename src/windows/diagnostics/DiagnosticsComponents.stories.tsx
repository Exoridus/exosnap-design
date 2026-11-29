import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import './diagnostics.css';
import { Button } from '../../components';
import { DeviceCapabilityPanel, DeviceCodecChip } from './DeviceCapabilities';
import {
  DiagnosticsPipeline,
  DiagnosticsReferenceRow,
  DiagnosticsSelfTestRow,
  DiagnosticsStatusTile,
} from './DiagnosticsPrimitives';
import { DiagnosticsResourcesCard } from './DiagnosticsResources';
import { DiagnosticsSessionTimeline } from './DiagnosticsSessionTimeline';

const meta = {
  title: 'Components/Diagnostics',
  parameters: {
    docs: {
      description: {
        component:
          'Source-shaped Diagnostics counterparts. All measurements and adapter facts in these stories are synthetic examples. Unavailable data is typed independently of its display value.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="diag-component-preview" style={{ width: 780, maxWidth: '100%', padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const StatusTile: Story = {
  render: () => (
    <div style={{ maxWidth: 280 }}>
      <DiagnosticsStatusTile
        tile={{
          id: 'audio',
          title: 'Audio sync',
          value: '+0.5 ms',
          sub: '48 kHz · Stereo',
          detail: 'Peak 1.7 ms · 1 source silent',
          tone: 'warn',
          valueTone: 'ok',
        }}
      />
    </div>
  ),
};
export const ValueSeverity: Story = {
  render: () => (
    <div style={{ maxWidth: 280 }}>
      <DiagnosticsStatusTile
        tile={{
          id: 'encoder',
          title: 'Encoder',
          value: 'AV1',
          sub: 'p99 18.4 ms · budget 16.67 ms',
          subTinted: 'p99 18.4 ms',
          subTone: 'warn',
          detail: 'Backlog 0',
        }}
      />
    </div>
  ),
};
export const Pipeline: Story = { render: () => <DiagnosticsPipeline paused={false} /> };
export const ReferenceRow: Story = {
  render: () => (
    <DiagnosticsReferenceRow
      title="Self-test"
      summary="PASS · capture, encoder, muxer, output path, audio devices"
      trailing={
        <Button quiet size="compact" onClick={fn()}>
          Run again
        </Button>
      }
    >
      <DiagnosticsSelfTestRow
        result={{
          title: 'Capture',
          status: 'PASS',
          detail: 'Synthetic Windows Graphics Capture check',
          tone: 'pass',
          notRun: false,
        }}
      />
    </DiagnosticsReferenceRow>
  ),
};
export const SelfTestNotRun: Story = {
  render: () => (
    <DiagnosticsSelfTestRow
      result={{
        title: 'Capture',
        status: 'Not run',
        detail: 'The fixture self-test has not run.',
        tone: 'pass',
        notRun: true,
      }}
    />
  ),
};
export const HardwareCapabilities: Story = { render: () => <DeviceCapabilityPanel /> };
export const HardwareEmpty: Story = { render: () => <DeviceCapabilityPanel mode="empty" /> };
export const CodecChips: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 8 }}>
      <DeviceCodecChip label="H.264" available />
      <DeviceCodecChip label="HEVC" available />
      <DeviceCodecChip label="AV1" available={false} />
    </div>
  ),
};
export const AudioResources: Story = {
  render: () => (
    <DiagnosticsResourcesCard
      groups={[
        {
          title: 'Physical capture',
          rows: [
            {
              identity: 'WASAPI · Desktop audio',
              metrics: [
                { label: 'Processing time', available: true, value: '3.6 ms' },
                {
                  label: 'Device-clock drift',
                  available: false,
                  reason: 'The fixture has no device-clock sample.',
                },
              ],
            },
          ],
        },
      ]}
    />
  ),
};

export const SessionTimeline: Story = {
  render: () => (
    <DiagnosticsSessionTimeline
      durationMs={758000}
      mediaDurationMs={757400}
      marks={[
        {
          startMs: 705000,
          durationMs: 53000,
          title: 'Recorder GPU work exceeded its frame budget',
          text: '11:45',
          worstText: '18.4 ms',
        },
      ]}
      onOpenAt={fn()}
    />
  ),
};
