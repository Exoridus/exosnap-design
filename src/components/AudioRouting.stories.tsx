import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import {
  AudioRoutingPanel,
  createAudioRoutingState,
  type AudioRoutingPanelProps,
} from './AudioRouting';
import { createAudioSource } from '../mocks/audioRouting';

const meta = {
  title: 'Components/Audio routing',
  component: AudioRoutingPanel,
  tags: ['autodocs'],
  args: {
    state: createAudioRoutingState(),
    readOnly: false,
    active: false,
    initialSourceOpen: false,
    onChange: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          'Native AudioRoutingPanel, AudioTrackCard and AudioSourceDetailsPopup contracts. Sources are shared across assigned tracks; each route has independent gain and mute. All devices are deterministic fixtures.',
      },
    },
  },
  render: function Render(args: AudioRoutingPanelProps) {
    const [, updateArgs] = useArgs<AudioRoutingPanelProps>();
    return (
      <div style={{ maxWidth: 660 }}>
        <AudioRoutingPanel
          {...args}
          onChange={(state) => {
            args.onChange?.(state);
            updateArgs({ state });
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof AudioRoutingPanel>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {};
const multiple = createAudioRoutingState();
multiple.sources.push(createAudioSource('microphone', 'mic-1'));
multiple.tracks.push({
  id: 'audio-2',
  name: 'Commentary',
  enabled: true,
  routes: [{ id: 'route-2', sourceId: 'mic-1', gain: 0, muted: false }],
});
export const MultipleTracks: Story = { args: { state: multiple } };
export const SourceDetails: Story = { args: { state: multiple, initialSourceOpen: true } };
export const ActivePlan: Story = { args: { state: multiple, readOnly: true, active: true } };
export const Empty: Story = { args: { state: { sources: [], tracks: [], monitorTrackIds: null } } };
