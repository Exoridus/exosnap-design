import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../src/tokens/theme';
import { RecordSourceToggle } from '../src/components/RecordSourceToggle';
import { RecordActionButton } from '../src/components/RecordActionButton';

afterEach(() => vi.useRealTimers());

describe('native RecordSourceToggle', () => {
  it('exposes a controlled checkbox and forwards mouse, keyboard and source context actions', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onContextMenu = vi.fn((event) => event.preventDefault());
    const view = render(
      <RecordSourceToggle
        shortLabel="MIC"
        accessibleLabel="Microphone"
        glyph="mic"
        onClick={onClick}
        onContextMenu={onContextMenu}
      />,
    );
    const control = screen.getByRole('checkbox', { name: 'Microphone' });
    expect(control).not.toBeChecked();
    await user.click(control);
    expect(onClick).toHaveBeenCalledOnce();
    expect(control).not.toBeChecked();
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
    fireEvent.contextMenu(control, { clientX: 20, clientY: 24 });
    expect(onContextMenu).toHaveBeenCalledOnce();
    view.rerender(
      <RecordSourceToggle
        shortLabel="MIC"
        accessibleLabel="Microphone"
        checkedState
        onClick={onClick}
      />,
    );
    expect(control).toBeChecked();
  });

  it('keeps a disabled source hoverable for its reason after exactly 400ms without allowing activation', () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    const reason = 'Unavailable — no microphone was detected.';
    render(
      <RecordSourceToggle
        shortLabel="MIC"
        accessibleLabel="Microphone"
        available={false}
        unavailableReason={reason}
        onClick={onClick}
      />,
    );
    const control = screen.getByRole('checkbox', { name: 'Microphone' });
    expect(control).toBeDisabled();
    expect(control).toHaveAccessibleDescription(reason);
    fireEvent.click(control);
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.pointerEnter(control.parentElement!);
    act(() => vi.advanceTimersByTime(399));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('tooltip').textContent).toBe(`Microphone\n${reason}`);
    fireEvent.pointerLeave(control.parentElement!);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('keeps meter bands fixed to level thresholds when a checked source is locked', () => {
    const props = {
      shortLabel: 'SYS',
      accessibleLabel: 'System audio',
      checkedState: true,
      available: false,
      onClick: vi.fn(),
    };
    const view = render(
      <ThemeProvider>
        <RecordSourceToggle {...props} meterLevel={0.95} />
      </ThemeProvider>,
    );
    const control = screen.getByRole('checkbox', { name: 'System audio' });
    expect(control).toBeDisabled();
    expect(control).toBeChecked();
    expect(control.querySelectorAll('[data-meter-band]')).toHaveLength(3);
    const band = (name: string) => control.querySelector(`[data-meter-band="${name}"]`)!;
    expect(Number(band('normal').getAttribute('height'))).toBeCloseTo(72);
    expect(Number(band('caution').getAttribute('height'))).toBeCloseTo(18);
    expect(Number(band('alarm').getAttribute('height'))).toBeCloseTo(5);
    expect(band('normal')).toHaveAttribute('fill', 'var(--exo-accent)');
    expect(band('alarm')).toHaveAttribute('fill-opacity', '0.38');
    view.rerender(
      <ThemeProvider>
        <RecordSourceToggle {...props} meterLevel={0.8} />
      </ThemeProvider>,
    );
    expect(Number(band('normal').getAttribute('height'))).toBeCloseTo(72);
    expect(Number(band('caution').getAttribute('height'))).toBeCloseTo(8);
    expect(control.querySelector('[data-meter-band="alarm"]')).toBeNull();
    view.rerender(
      <ThemeProvider>
        <RecordSourceToggle {...props} meterLevel={-0.2} />
      </ThemeProvider>,
    );
    expect(control.querySelector('svg')).toBeNull();
  });

  it('explains an available error on its own tooltip line, without inventing a disabled state', () => {
    vi.useFakeTimers();
    render(
      <RecordSourceToggle
        shortLabel="CAM"
        accessibleLabel="Webcam"
        errorState
        unavailableReason="Fixture camera error"
        onClick={vi.fn()}
      />,
    );
    const control = screen.getByRole('checkbox', { name: 'Webcam' });
    expect(control).toBeEnabled();
    expect(control).not.toHaveAccessibleDescription();
    fireEvent.pointerEnter(control.parentElement!);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByRole('tooltip').textContent).toBe('Webcam\nFixture camera error');
  });
});

describe('native RecordActionButton', () => {
  it('reaches its owner through keyboard activation and preserves focus through state changes', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    const view = render(
      <>
        <input aria-label="Other work" />
        <RecordActionButton accessibleLabel="Pause recording" glyph="pause" onClick={onClick} />
      </>,
    );
    const control = screen.getByRole('button', { name: 'Pause recording' });
    control.focus();
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledOnce();
    screen.getByRole('textbox', { name: 'Other work' }).focus();
    view.rerender(
      <>
        <input aria-label="Other work" />
        <RecordActionButton
          accessibleLabel="Resume recording"
          text="Resume"
          emphasised
          round={false}
          onClick={onClick}
        />
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'Other work' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Resume recording' })).toHaveTextContent('Resume');
  });

  it('guards an unavailable recommended action and keeps its exact caller-supplied reason reachable', () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    render(
      <RecordActionButton
        accessibleLabel="Stop recording"
        text="Stop"
        round={false}
        emphasised
        emphasisOutlined
        available={false}
        unavailableReason="The recording is finalizing."
        onClick={onClick}
      />,
    );
    const control = screen.getByRole('button', { name: 'Stop recording' });
    expect(control).toBeDisabled();
    expect(control).toHaveAccessibleDescription('The recording is finalizing.');
    fireEvent.click(control);
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.pointerEnter(control.parentElement!);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByRole('tooltip').textContent).toBe(
      'Stop recording\nThe recording is finalizing.',
    );
  });
});
