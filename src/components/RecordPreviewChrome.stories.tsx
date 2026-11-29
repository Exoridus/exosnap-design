import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { TestCard } from './index';
import { RecordPreviewChrome, type RecordPreviewChromeProps } from './RecordPreviewChrome';

const meta = {
  title: 'Patterns/Record preview chrome',
  component: RecordPreviewChrome,
  tags: ['autodocs'],
  args: {
    formatText: '1920×1080 · AV1 · 60 CFR',
    sourceText: 'Display: Display 1',
    sourceGlyph: 'display',
    sourceEnabled: true,
    overlayEnabled: true,
    webcamEnabled: false,
    controllerEnabled: false,
    controllerAvailable: true,
    controllerEditable: true,
    metricsVisible: false,
    dropsText: '0',
    driftText: '-8 ms',
    sizeText: '812 MB',
    initialOverlayMenuOpen: false,
    onSourceRequested: fn(),
    onWebcamRequested: fn(),
    onControllerRequested: fn(),
  },
  render: function Render(args: RecordPreviewChromeProps) {
    const [, updateArgs] = useArgs<RecordPreviewChromeProps>();
    return (
      <div
        style={{
          position: 'relative',
          width: 960,
          maxWidth: '100%',
          height: 540,
          overflow: 'hidden',
        }}
      >
        <TestCard />
        <RecordPreviewChrome
          {...args}
          onWebcamRequested={() => {
            args.onWebcamRequested();
            updateArgs({ webcamEnabled: true });
          }}
          onControllerRequested={(anchor) => {
            args.onControllerRequested(anchor);
            updateArgs({ controllerEnabled: true });
          }}
        />
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        component:
          'Released RecordPreviewChrome.qml: fixed-dark format/source controls over captured content, a themed Add overlay menu, independent webcam/controller edit permissions and caller-owned live statistics. These seeded statistics are deterministic fixture values. The full Recorder owns Source Picker and overlay settings actions.',
      },
    },
  },
} satisfies Meta<typeof RecordPreviewChrome>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Ready: Story = {};
export const OverlayMenu: Story = { args: { initialOverlayMenuOpen: true } };
export const Recording: Story = {
  args: {
    sourceEnabled: false,
    overlayEnabled: false,
    controllerEditable: false,
    metricsVisible: true,
  },
};
export const ExistingOverlays: Story = {
  args: { webcamEnabled: true, controllerEnabled: true, initialOverlayMenuOpen: true },
};
export const ControllerEditableWhileRecording: Story = {
  args: {
    sourceEnabled: false,
    overlayEnabled: false,
    controllerEditable: true,
    metricsVisible: true,
    initialOverlayMenuOpen: true,
  },
};
export const ControllerUnavailable: Story = {
  args: { controllerAvailable: false, initialOverlayMenuOpen: true },
};
export const LongSource: Story = {
  args: {
    sourceGlyph: 'app-window',
    sourceText:
      'Window: Sprint review, full walkthrough with the diagnostics overlay enabled — Google Chrome',
    formatText: '3840×2160 · HEVC Main 10 · 120 CFR · HDR10',
  },
};
