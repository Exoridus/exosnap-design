import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card } from './index';
import {
  SourceConfidence,
  recorderConfidenceIndicators,
  type SourceConfidenceIndicator,
} from './SourceConfidence';
import { CatalogPage, SourceNote } from '../foundations/Catalogs';
import { sourceParameters } from './playgroundShared';
import { useText } from '../locales';

const meta = {
  title: 'Components/Source confidence',
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true, sort: 'requiredFirst' },
    docs: {
      description: {
        component:
          'SourceConfidence.qml is a noninteractive readout. Each 20 × 24 px cell contains an original 18 px glyph; cells have an 8 px gap. Error/warning colors override inclusion, while an excluded source keeps a separate 20 × 1 px dim slash at −45°. Descriptions are exposed as accessible text and browser hover titles. Native tooltip appearance, device telemetry and pixel equivalence remain unqualified.',
      },
    },
  },
} satisfies Meta;
export default meta;

const defaultIndicators: SourceConfidenceIndicator[] = [
  { key: 'speaker', included: true, tone: 'normal', description: 'System audio: included.' },
  { key: 'microphone', included: false, tone: 'normal', description: 'Microphone: excluded.' },
  { key: 'webcam', included: false, tone: 'normal', description: 'Webcam: excluded.' },
];

function ConfidenceFrame({
  title,
  description,
  children,
  states,
}: {
  title: string;
  description: string;
  children: ReactNode;
  states?: { label: string; indicators: SourceConfidenceIndicator[] }[];
}) {
  return (
    <CatalogPage title={title} eyebrow="Component playground" description={description}>
      <p className="catalog-prose">
        Edit the inputs through <strong>Controls</strong>. These status cells expose text and hover
        descriptions; source selection stays in the Recorder transport.
      </p>
      <section aria-label="Live component" className="exo-stack" style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 16, margin: 0 }}>Live readout</h2>
        <Card>
          <div data-testid="live-component">{children}</div>
        </Card>
      </section>
      {states && (
        <section aria-label="Fixed state comparison" style={{ marginTop: 28 }}>
          <h2 style={{ fontSize: 16 }}>State comparison</h2>
          <div className="component-specimens">
            {states.map((state) => (
              <Card key={state.label} title={state.label}>
                <div inert>
                  <SourceConfidence indicators={state.indicators} />
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
      <SourceNote files={['SourceConfidence.qml', 'AppShell.qml', 'RecordTransportDock.qml']}>
        Glyph and geometry rules follow the pinned QML. Browser title tooltips and text
        accessibility replace Qt tooltip/static-text facilities. The Recorder fixture exposes
        inclusion and one global audio-failure flag, without per-device engine telemetry.
      </SourceNote>
    </CatalogPage>
  );
}

type IndicatorArgs = SourceConfidenceIndicator & { label: string };

export const Indicators: StoryObj<IndicatorArgs> = {
  args: { key: 'speaker', included: true, tone: 'normal', description: '', label: '' },
  argTypes: {
    key: {
      control: 'select',
      options: ['speaker', 'microphone', 'webcam'],
      description:
        'One typed row from the native indicators model. The shared component accepts an array of these rows.',
    },
    included: { control: 'boolean', description: 'False adds the separate dim exclusion slash.' },
    tone: { control: 'select', options: ['normal', 'warning', 'error'] },
    description: {
      control: 'text',
      description:
        'Accessible text and hover title. An empty value uses a localized source/status fallback.',
    },
    label: { control: 'text', description: 'Accessible group name; empty uses the active locale.' },
  },
  parameters: sourceParameters(
    ['SourceConfidence.qml'],
    'A typed single-row adapter exposes key, inclusion, tone and description as individual Controls. The shared component accepts an indicators array. Error and warning tone precedence is independent of the exclusion slash.',
  ),
  render: function Render(args) {
    const { label, ...indicator } = args;
    return (
      <ConfidenceFrame
        title="Source confidence"
        description="Control one native indicator row, inspect its semantic tone precedence, and compare complete source groups below."
        states={[
          {
            label: 'Included',
            indicators: defaultIndicators.map((item) => ({
              ...item,
              included: true,
              description: `${item.key}: included fixture.`,
            })),
          },
          {
            label: 'Excluded',
            indicators: defaultIndicators.map((item) => ({
              ...item,
              included: false,
              description: `${item.key}: excluded fixture.`,
            })),
          },
          {
            label: 'Warning, error and excluded error',
            indicators: [
              {
                key: 'speaker',
                included: true,
                tone: 'warning',
                description: 'System audio warning fixture.',
              },
              {
                key: 'microphone',
                included: true,
                tone: 'error',
                description: 'Microphone error fixture.',
              },
              {
                key: 'webcam',
                included: false,
                tone: 'error',
                description: 'Excluded webcam with an error fixture.',
              },
            ],
          },
        ]}
      >
        <SourceConfidence indicators={[indicator]} label={label} />
      </ConfidenceFrame>
    );
  },
};

interface RecorderBindingArgs {
  systemAudio: boolean;
  microphone: boolean;
  webcam: boolean;
  audioFailure: boolean;
}

function RecorderBindingReadout({ audioFailure, ...included }: RecorderBindingArgs) {
  const text = useText();
  return (
    <SourceConfidence
      indicators={recorderConfidenceIndicators(
        { ...included, failure: audioFailure ? 'audio' : null },
        text,
      )}
    />
  );
}

export const RecorderBinding: StoryObj<RecorderBindingArgs> = {
  args: { systemAudio: true, microphone: false, webcam: false, audioFailure: false },
  argTypes: {
    systemAudio: { control: 'boolean', description: 'Existing Recorder system-audio inclusion.' },
    microphone: { control: 'boolean', description: 'Existing Recorder microphone inclusion.' },
    webcam: { control: 'boolean', description: 'Existing Recorder webcam inclusion.' },
    audioFailure: {
      control: 'boolean',
      description:
        'Maps the existing global mock audio failure to a warning on included audio cells. The description explicitly leaves the affected input unspecified; webcam and excluded audio cells are unchanged.',
    },
  },
  parameters: sourceParameters(
    ['SourceConfidence.qml', 'AppShell.qml'],
    'A serializable adapter exposes the Recorder booleans and its global audio-failure flag. Inclusion does not establish native device health. Theme and locale follow the global toolbar.',
  ),
  render: function Render(args) {
    return (
      <ConfidenceFrame
        title="Recorder confidence binding"
        description="The header derives its readout from the same inclusion state as the Recorder transport. Toggle the global mock failure to inspect how uncertainty is described."
      >
        <RecorderBindingReadout {...args} />
      </ConfidenceFrame>
    );
  },
};
