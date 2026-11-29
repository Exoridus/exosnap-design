import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  SourceConfidence,
  recorderConfidenceIndicators,
  type SourceConfidenceIndicator,
} from '../src/components/SourceConfidence';
import { createRecorder, recorderReducer } from '../src/mocks/recorder';
import { ThemeProvider } from '../src/tokens/theme';

const english = (_de: string, en: string) => en;
const german = (de: string) => de;

describe('native source-confidence readout', () => {
  it('exposes descriptive text and hover titles without becoming another control', async () => {
    const user = userEvent.setup();
    const indicators = recorderConfidenceIndicators(createRecorder('ready'), english);
    render(
      <ThemeProvider locale="en">
        <button>Before readout</button>
        <SourceConfidence indicators={indicators} />
        <button>After readout</button>
      </ThemeProvider>,
    );
    const group = screen.getByRole('group', { name: 'Source confidence' });
    expect(group.querySelectorAll('button, input, [role="switch"], [tabindex]')).toHaveLength(0);
    expect(screen.getByText('System audio: included.')).toBeInTheDocument();
    expect(screen.getByText('Microphone: excluded.')).toBeInTheDocument();
    const microphone = screen.getByTitle('Microphone: excluded.');
    await user.click(microphone);
    expect(microphone).toHaveAttribute('data-included', 'false');
    screen.getByRole('button', { name: 'Before readout' }).focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After readout' })).toHaveFocus();
  });

  it('reflects transport state updates and removes the exclusion slash when included', () => {
    const state = createRecorder('ready');
    const { rerender } = render(
      <SourceConfidence indicators={recorderConfidenceIndicators(state, english)} />,
    );
    const excluded = screen.getByTitle('Microphone: excluded.');
    expect(excluded.querySelector('.source-confidence-exclusion')).not.toBeNull();
    const changed = recorderReducer(state, { type: 'toggle', device: 'microphone' });
    rerender(<SourceConfidence indicators={recorderConfidenceIndicators(changed, english)} />);
    const included = screen.getByTitle('Microphone: included.');
    expect(included).toHaveAttribute('data-included', 'true');
    expect(included.querySelector('.source-confidence-exclusion')).toBeNull();
  });

  it('keeps error and warning tone precedence while exclusion remains independent', () => {
    const indicators: SourceConfidenceIndicator[] = [
      { key: 'speaker', included: false, tone: 'error', description: 'Excluded source error.' },
      { key: 'microphone', included: true, tone: 'warning', description: 'Included warning.' },
      { key: 'webcam', included: true, tone: 'normal', description: 'Included camera.' },
    ];
    render(<SourceConfidence indicators={indicators} />);
    const error = screen.getByTitle('Excluded source error.');
    expect(error).toHaveAttribute('data-tone', 'error');
    expect(error.querySelector('.source-confidence-exclusion')).not.toBeNull();
    expect(screen.getByTitle('Included warning.')).toHaveAttribute('data-tone', 'warning');
    expect(screen.getByTitle('Included camera.')).toHaveAttribute('data-tone', 'success');
  });

  it('labels a mock audio failure as unspecified instead of inventing failed-device telemetry', () => {
    const state = { ...createRecorder('recording-audio-degraded'), microphone: true, webcam: true };
    const indicators = recorderConfidenceIndicators(state, english);
    for (const indicator of indicators.filter((item) => item.key !== 'webcam')) {
      expect(indicator.tone).toBe('warning');
      expect(indicator.description).toContain('affected input is unspecified');
      expect(indicator.description).not.toMatch(/unavailable|disconnected/);
    }
    expect(indicators.find((item) => item.key === 'webcam')).toMatchObject({
      included: true,
      tone: 'normal',
      description: 'Webcam: included.',
    });
    const excluded = recorderConfidenceIndicators({ ...state, microphone: false }, english);
    expect(excluded.find((item) => item.key === 'microphone')).toMatchObject({
      included: false,
      tone: 'normal',
      description: 'Microphone: excluded.',
    });
  });

  it.each(['encoder', 'output'] as const)(
    'does not assign a %s failure to source devices',
    (failure) => {
      const indicators = recorderConfidenceIndicators({ ...createRecorder(), failure }, english);
      expect(indicators.every((item) => item.tone === 'normal')).toBe(true);
    },
  );

  it('uses the active locale for the group and fallback description, and preserves caller text', () => {
    const { rerender } = render(
      <ThemeProvider theme="dark" locale="de">
        <SourceConfidence indicators={recorderConfidenceIndicators(createRecorder(), german)} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('group', { name: 'Quellenstatus' })).toBeInTheDocument();
    expect(screen.getByTitle('Systemaudio: in Aufnahme enthalten.')).toBeInTheDocument();
    rerender(
      <ThemeProvider theme="light" locale="en">
        <SourceConfidence
          label="   "
          indicators={[
            { key: 'microphone', included: false, description: '   ' },
            { key: 'webcam', included: true, description: 'External camera included.' },
          ]}
        />
      </ThemeProvider>,
    );
    expect(screen.getByRole('group', { name: 'Source confidence' })).toBeInTheDocument();
    expect(screen.getByTitle('Microphone: excluded.')).toBeInTheDocument();
    expect(screen.getByText('External camera included.')).toBeInTheDocument();
  });
});
