import { Icon } from './index';
import { useText } from '../locales';
import type { RecorderState } from '../mocks/recorder';
import './source-confidence.css';

export type SourceConfidenceKey = 'speaker' | 'microphone' | 'webcam';
export type SourceConfidenceTone = 'normal' | 'warning' | 'error';
export interface SourceConfidenceIndicator {
  key: SourceConfidenceKey;
  included: boolean;
  tone?: SourceConfidenceTone;
  /** Complete source/status description, exposed as text and a hover tooltip. */
  description: string;
}
export interface SourceConfidenceProps {
  indicators: readonly SourceConfidenceIndicator[];
  label?: string;
  className?: string;
}

type TextResolver = (de: string, en: string) => string;
const sourceLabels = {
  speaker: ['Systemaudio', 'System audio'],
  microphone: ['Mikrofon', 'Microphone'],
  webcam: ['Webcam', 'Webcam'],
} as const;

function inclusionDescription(key: SourceConfidenceKey, included: boolean, text: TextResolver) {
  const [germanLabel, englishLabel] = sourceLabels[key];
  const label = text(germanLabel, englishLabel);
  const state = included
    ? text('in Aufnahme enthalten', 'included')
    : text('nicht in Aufnahme enthalten', 'excluded');
  return `${label}: ${state}.`;
}

/**
 * Adapter for the existing Recorder fixture. It has a global audio-failure flag,
 * not native per-device health telemetry, so warnings explicitly retain uncertainty.
 */
export function recorderConfidenceIndicators(
  state: Pick<RecorderState, 'systemAudio' | 'microphone' | 'webcam' | 'failure'>,
  text: TextResolver,
): SourceConfidenceIndicator[] {
  const sources: [SourceConfidenceKey, boolean][] = [
    ['speaker', state.systemAudio],
    ['microphone', state.microphone],
    ['webcam', state.webcam],
  ];
  return sources.map(([key, included]) => {
    const unspecifiedAudioFailure = state.failure === 'audio' && key !== 'webcam' && included;
    return {
      key,
      included,
      tone: unspecifiedAudioFailure ? 'warning' : 'normal',
      description:
        inclusionDescription(key, included, text) +
        (unspecifiedAudioFailure
          ? text(
              ' Die Audioaufnahme ist beeinträchtigt; der betroffene Eingang ist in diesem Beispiel nicht bekannt.',
              ' Audio capture is degraded; the affected input is unspecified in this fixture.',
            )
          : ''),
    };
  });
}

/** Noninteractive readout corresponding to SourceConfidence.qml, not a source toggle. */
export function SourceConfidence({ indicators, label, className = '' }: SourceConfidenceProps) {
  const text = useText();
  return (
    <div
      className={`source-confidence ${className}`}
      role="group"
      aria-label={label?.trim() || text('Quellenstatus', 'Source confidence')}
      data-native-source="app/quick/ExoSnap/Quick/SourceConfidence.qml"
    >
      {indicators.map((indicator) => {
        const tone =
          indicator.tone === 'error' || indicator.tone === 'warning'
            ? indicator.tone
            : indicator.included
              ? 'success'
              : 'dim';
        const description =
          indicator.description.trim() ||
          inclusionDescription(indicator.key, indicator.included, text) +
            (indicator.tone === 'error'
              ? text(' Fehlerstatus.', ' Error state.')
              : indicator.tone === 'warning'
                ? text(' Warnstatus.', ' Warning state.')
                : '');
        return (
          <span
            key={indicator.key}
            className="source-confidence-cell"
            data-source={indicator.key}
            data-included={indicator.included}
            data-tone={tone}
            title={description}
          >
            <Icon name={indicator.key === 'microphone' ? 'mic' : indicator.key} size={18} />
            {!indicator.included && (
              <span className="source-confidence-exclusion" aria-hidden="true" />
            )}
            <span className="source-confidence-description">{description}</span>
          </span>
        );
      })}
    </div>
  );
}
