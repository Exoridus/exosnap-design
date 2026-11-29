import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { TestCard } from './index';
import { PreviewMetricsOverlay, type PreviewMetricsOverlayProps } from './PreviewMetricsOverlay';

const meta = {
  title: 'Patterns/Preview metrics',
  component: PreviewMetricsOverlay,
  tags: ['autodocs'],
  args: {
    frameReady: true,
    presentationRate: 60,
    sourceDeliveryRate: 30,
    frameTimeP95Ms: 16.8,
    frameTimeP99Ms: 17.2,
    expanded: false,
    onToggle: fn(),
  },
  render: function Render(args: PreviewMetricsOverlayProps) {
    const [, updateArgs] = useArgs<PreviewMetricsOverlayProps>();
    return (
      <div>
        <p style={{ color: 'var(--exo-text-muted)', fontSize: 12, marginBottom: 12 }}>
          Deterministic metrics fixture · these values are not browser recording telemetry.
        </p>
        <div
          style={{
            position: 'relative',
            width: 640,
            maxWidth: '100%',
            height: 360,
            overflow: 'hidden',
          }}
        >
          <TestCard />
          <PreviewMetricsOverlay
            {...args}
            style={{ top: 12, right: 12 }}
            onToggle={(expanded) => {
              args.onToggle(expanded);
              updateArgs({ expanded });
            }}
          />
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        component:
          'Controlled PreviewMetricsOverlay.qml composition. Source delivery and scene presentation are distinct rates. p95/p99 retain two decimals. The overlay is UI, not part of a recorded video frame.',
      },
    },
  },
} satisfies Meta<typeof PreviewMetricsOverlay>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Collapsed: Story = {};
export const Expanded: Story = { args: { expanded: true } };
export const AwaitingFrame: Story = {
  args: {
    frameReady: false,
    presentationRate: 0,
    sourceDeliveryRate: 0,
    frameTimeP95Ms: 0,
    frameTimeP99Ms: 0,
  },
};
