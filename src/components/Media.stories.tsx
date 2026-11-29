import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { AudioMeter, LevelMeterScale, RidgeScene, Slider, TestCard, Waveform } from './index';
import { familyParameters, Playground, sourceParameters } from './playgroundShared';

const meta = {
  title: 'Components/Media',
  tags: ['autodocs'],
  parameters: familyParameters('Deterministic audio measurements and code-drawn preview fixtures.'),
} satisfies Meta;
export default meta;

type AudioArgs = ComponentProps<typeof AudioMeter> &
  Pick<ComponentProps<typeof Waveform>, 'seed' | 'height'>;
export const Audio: StoryObj<AudioArgs> = {
  args: { label: 'System audio', value: 64, seed: 7, height: 48 },
  argTypes: {
    label: { control: 'text' },
    value: { control: { type: 'range', min: 0, max: 100, step: 1 } },
    seed: {
      control: { type: 'number', min: 0, max: 100, step: 1 },
      description: 'Deterministic Waveform fixture seed; not sampled audio.',
    },
    height: {
      control: { type: 'range', min: 16, max: 120, step: 1 },
      description: 'Waveform height in CSS pixels.',
    },
  },
  parameters: sourceParameters(
    ['ExoLevelMeter.qml', 'ExoLevelMeterScale.qml', 'EditTimeline.qml'],
    'Combines actual meter, scale and deterministic waveform exports. Value is a 0–100 fixture level. It does not sample a microphone or decode audio; native waveform generation is absent.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<AudioArgs>();
    return (
      <Playground
        title="Audio meter and waveform"
        description="Explore fixture level, waveform seed and height. The readout is synthetic and does not use a connected audio device."
        sources={['ExoLevelMeter.qml', 'ExoLevelMeterScale.qml', 'EditTimeline.qml']}
        notes="Synthetic samples and illustrative decibel conversion; no native audio service or waveform decoder."
        states={[
          { label: 'Silence', content: <AudioMeter label={args.label} value={0} /> },
          { label: 'Nominal', content: <AudioMeter label={args.label} value={64} /> },
          { label: 'Peak', content: <AudioMeter label={args.label} value={100} /> },
        ]}
      >
        <AudioMeter label={args.label} value={args.value} />
        <LevelMeterScale />
        <Waveform seed={args.seed} height={args.height} />
        <Slider
          label="Synthetic level"
          value={args.value}
          onChange={(value) => updateArgs({ value })}
        />
      </Playground>
    );
  },
};

type PreviewArgs = ComponentProps<typeof RidgeScene> & { kind: 'test-card' | 'synthetic-scene' };
export const Preview: StoryObj<PreviewArgs> = {
  args: { kind: 'test-card', time: 42.5, thumbnail: false },
  argTypes: {
    kind: {
      control: 'inline-radio',
      options: ['test-card', 'synthetic-scene'],
      description:
        'Story composition: selects TestCard or RidgeScene; no native footage is imported.',
    },
    time: {
      control: { type: 'range', min: 0, max: 120, step: 0.5 },
      if: { arg: 'kind', eq: 'synthetic-scene' },
    },
    thumbnail: {
      control: 'boolean',
      if: { arg: 'kind', eq: 'synthetic-scene' },
      description: 'Omits the incidental SCORE annotation while preserving the synthetic scene.',
    },
  },
  parameters: sourceParameters(
    ['PreviewTestCard.qml', 'EditPlayer.qml'],
    'The test card follows native bar/grid/label values in CSS. RidgeScene is an explicitly synthetic teaching asset, not original game media or a native capture. Neither view is pixel qualified.',
  ),
  render: function Render(args) {
    return (
      <Playground
        title="Preview fixtures"
        description="Choose the source-backed test-card drawing or the explicitly synthetic scene. Scene Controls expose time and thumbnail annotation."
        sources={['PreviewTestCard.qml', 'EditPlayer.qml']}
        notes="The test card uses a 16:9 target; Canvas rounding remains unqualified. The scene is a replacement teaching fixture, not native media."
      >
        <div
          style={{
            aspectRatio: '16 / 9',
            width: '100%',
            maxWidth: 850,
            overflow: 'hidden',
            borderRadius: 'var(--exo-radius-md)',
          }}
        >
          {args.kind === 'test-card' ? (
            <TestCard />
          ) : (
            <RidgeScene time={args.time} thumbnail={args.thumbnail} />
          )}
        </div>
      </Playground>
    );
  },
};
