import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesignReplay } from '../src/inspector/DesignReplay';
import { builtinTargets } from '../src/targets/catalog';
import { RecoveryOverlay } from '../src/windows/auxiliary/RecoveryOverlay';

function Fixture({ scenario = 'v012-recording-recovery' }: { scenario?: string }) {
  const document = builtinTargets.find(
    (item) => item.document.scene?.scenario === scenario,
  )!.document;
  return (
    <DesignReplay document={{ ...document, globals: { ...document.globals, locale: 'en' } }}>
      <RecoveryOverlay scenario={scenario} />
    </DesignReplay>
  );
}
afterEach(() => vi.useRealTimers());

describe('recording recovery development workflow', () => {
  it('keeps cancellation busy until the worker settles and retains the candidate for retry', () => {
    vi.useFakeTimers();
    render(<Fixture />);
    const row = screen.getAllByRole('region', { name: /Interrupted recording/ })[0];
    fireEvent.click(within(row).getByRole('button', { name: /Finish saving/ }));
    fireEvent.click(within(row).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Decide later' })).toBeDisabled();
    expect(within(row).getByRole('progressbar')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(400));
    expect(within(row).getByRole('status')).toHaveTextContent('Cancelled');
    expect(within(row).queryByRole('alert')).not.toBeInTheDocument();
    expect(within(row).getByRole('button', { name: /Finish saving/ })).toBeEnabled();
    fireEvent.click(within(row).getByRole('button', { name: /Finish saving/ }));
    act(() => vi.advanceTimersByTime(2000));
    expect(row).not.toBeInTheDocument();
    expect(screen.getAllByRole('region', { name: /Interrupted recording/ })).toHaveLength(1);
  });

  it('keeps a failed recording visible with a retry action and requires two-step deletion', () => {
    vi.useFakeTimers();
    render(<Fixture scenario="v012-recovery-failed" />);
    const row = screen.getAllByRole('region', { name: /Interrupted recording/ })[0];
    expect(within(row).getByRole('alert')).toHaveTextContent(/could not be saved/i);
    fireEvent.click(within(row).getByRole('button', { name: /Finish saving/ }));
    act(() => vi.advanceTimersByTime(2000));
    expect(within(row).getByRole('alert')).toHaveTextContent(/could not be saved/i);
    fireEvent.click(within(row).getByRole('button', { name: /^Delete / }));
    expect(row).toBeInTheDocument();
    fireEvent.click(within(row).getByRole('button', { name: /^Confirm deleting / }));
    expect(row).not.toBeInTheDocument();
  });

  it('reports a resume request without claiming that capture has already restarted', () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: /Continue recording into/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Recording resume requested');
  });
});
