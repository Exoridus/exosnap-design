import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Diagnostics } from '../src/windows/Auxiliary';
import { ThemeProvider } from '../src/tokens/theme';
import { createLedgerSession, isLedgerScenario } from '../src/mocks/ledger';
import { DiagnosticsResourcesCard } from '../src/windows/diagnostics/DiagnosticsResources';
import { DiagnosticsStatusTile } from '../src/windows/diagnostics/DiagnosticsPrimitives';

function mount(scenario = 'diagnostics-healthy', onOpenAt = vi.fn()) {
  return render(
    <ThemeProvider locale="en">
      <Diagnostics scenario={scenario} onOpenAt={onOpenAt} />
    </ThemeProvider>,
  );
}

describe('native Diagnostics surfaces', () => {
  it('starts with readiness, independently opts into measurement sources, and keeps the fixture provenance visible', async () => {
    const user = userEvent.setup();
    mount();
    const toggle = screen.getByRole('switch', { name: 'In-depth diagnostics' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('heading', { name: 'Ready to record' })).toBeVisible();
    expect(document.querySelectorAll('[data-diagnostic-tile]')).toHaveLength(4);
    expect(screen.queryByRole('region', { name: 'Live pipeline' })).not.toBeInTheDocument();
    expect(screen.getByText('Synthetic fixture · no live measurements')).toBeVisible();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('region', { name: 'Measurement sources' })).toHaveTextContent(
      'Waiting for a recording',
    );
    expect(screen.getByRole('button', { name: /^Self-test PASS/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('preserves log search and severity when returning through Overview', async () => {
    const user = userEvent.setup();
    mount();
    await user.click(screen.getByRole('button', { name: 'Open logs' }));
    await user.type(screen.getByPlaceholderText('Search'), 'Audio');
    await user.selectOptions(screen.getByLabelText('Severity'), 'warning');
    await user.click(screen.getByRole('button', { name: 'Overview' }));
    await user.click(screen.getByRole('button', { name: 'Open logs' }));
    expect(screen.getByPlaceholderText('Search')).toHaveValue('Audio');
    expect(screen.getByLabelText('Severity')).toHaveValue('warning');
    expect(screen.getByRole('log').querySelectorAll('.log-line')).toHaveLength(1);
  });

  it('inspects a second adapter without changing which device is active', async () => {
    const user = userEvent.setup();
    mount('diagnostics-device');
    const active = screen.getByRole('button', { name: 'NVIDIA GeForce RTX 5070 Ti' });
    const secondary = screen.getByRole('button', { name: 'Intel UHD Graphics 770' });
    expect(active).toHaveAttribute('data-active', 'true');
    await user.click(secondary);
    expect(secondary).toHaveAttribute('aria-pressed', 'true');
    expect(active).toHaveAttribute('data-active', 'true');
    const matrix = screen.getByRole('region', { name: 'Adapter capabilities' });
    expect(matrix).toHaveTextContent('Intel UHD Graphics 770');
    expect(matrix).toHaveTextContent('Not probed');
    expect(matrix).not.toHaveTextContent('CQ · VBR · CBR');
  });

  it('keeps an empty adapter scan empty and reports its deterministic scan result', async () => {
    const user = userEvent.setup();
    mount('diagnostics-device-empty');
    expect(screen.getByText('No adapters found in this fixture.')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Adapter capabilities' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Rescan adapters' }));
    expect(screen.getByRole('status')).toHaveTextContent('Fixture scan complete · 0 adapters');
  });

  it('separates a connected provider with no data from a provider denied access', () => {
    const view = mount('diagnostics-live-present-no-data-collapsed');
    const sources = screen.getByRole('region', { name: 'Measurement sources' });
    expect(sources).toHaveTextContent('Connected, waiting for data');
    expect(sources).not.toHaveTextContent('0 ms');
    view.unmount();
    mount('diagnostics-live-opt-in-unelevated-collapsed');
    expect(screen.getByRole('region', { name: 'Measurement sources' })).toHaveTextContent(
      'Unavailable — access denied',
    );
    expect(screen.getByRole('heading', { name: 'Ready to record' })).toBeVisible();
  });

  it('shows six frozen pipeline stages while paused and keeps an unmeasured stage distinct from zero queue depth', () => {
    mount('diagnostics-live-paused-expanded');
    const pipeline = screen.getByRole('region', { name: 'Paused pipeline' });
    expect(pipeline.querySelectorAll('[data-pipeline-stage]')).toHaveLength(6);
    expect(within(pipeline).getByLabelText('Muxer: —')).toHaveTextContent('—');
    expect(within(pipeline).getByLabelText('Mux queue: 0')).toHaveTextContent('0');
    expect(screen.getByText('Paused · last fixture snapshot frozen')).toBeVisible();
  });

  it('renders a typed not-run self-test before a local fixture recheck', async () => {
    const user = userEvent.setup();
    mount('diagnostics-unchecked');
    await user.click(screen.getByRole('button', { name: 'Self-test Not run yet' }));
    const capture = screen.getByLabelText('Capture: Not run');
    expect(capture).toHaveAttribute('data-not-run', 'true');
    expect(capture).not.toHaveTextContent('PASS');
    await user.click(screen.getByRole('button', { name: 'Run again' }));
    expect(screen.getByLabelText('Capture: PASS')).toHaveAttribute('data-not-run', 'false');
    expect(screen.getByRole('status')).toHaveTextContent('Fixture self-test complete');
  });

  it('opens stopped-session marks at the source occurrence and retains frozen evidence', async () => {
    const user = userEvent.setup(),
      onOpenAt = vi.fn();
    mount('diagnostics-live-after-stop-expanded', onOpenAt);
    const ledger = screen.getByRole('region', { name: 'Synthetic session ledger' });
    expect(within(ledger).getByRole('heading', { name: 'Last session' })).toBeVisible();
    expect(ledger.querySelector('[data-ledger-id]')).toHaveAttribute(
      'data-ledger-id',
      'rec.gpu.contention',
    );
    await user.click(screen.getByRole('button', { name: 'Open occurrence at 00:03' }));
    expect(onOpenAt).toHaveBeenCalledWith(3000);
    expect(screen.queryByRole('button', { name: 'Check audio devices' })).not.toBeInTheDocument();
  });

  it('prepares a support bundle containing only the explicit fixture snapshot', async () => {
    const user = userEvent.setup();
    mount('diagnostics-live-degraded-expanded');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    const dialog = screen.getByRole('dialog', { name: 'Support bundle · fixture' });
    const link = within(dialog).getByRole('link', { name: 'Download fixture bundle' });
    const bundle = JSON.parse(decodeURIComponent(link.getAttribute('href')!.split(',')[1]));
    expect(bundle.synthetic).toBe(true);
    expect(bundle.ledger.entries.map((entry: { entryId: string }) => entry.entryId)).toContain(
      'rec.audio.degraded',
    );
    expect(bundle.logs[0].message).toContain('[fixture]');
    expect(bundle.logs.length).toBeGreaterThan(bundle.ledger.entries.length);
  });

  it('opens an unmarked timeline position and resolves a marked span to its exact occurrence start', () => {
    const onOpenAt = vi.fn();
    mount('diagnostics-live-after-stop-collapsed', onOpenAt);
    const track = document.querySelector<HTMLElement>('.diag-session-marks')!;
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 100 } as DOMRect);
    fireEvent.click(track, { clientX: 10 });
    expect(onOpenAt).toHaveBeenLastCalledWith(1250);
    fireEvent.click(track, { clientX: 70 });
    expect(onOpenAt).toHaveBeenLastCalledWith(3000);
  });
});

describe('typed Diagnostics facts', () => {
  it('renders unavailable resource data as unmeasured even when its payload has a zero value', () => {
    render(
      <ThemeProvider locale="en">
        <DiagnosticsResourcesCard
          groups={[
            {
              title: 'Physical capture',
              rows: [
                {
                  identity: 'capture-1',
                  metrics: [
                    {
                      label: 'Clock drift',
                      available: false,
                      value: '0 ms',
                      reason: 'No clock sample',
                    },
                    { label: 'Dropped packets', available: true, value: '0' },
                  ],
                },
              ],
            },
          ]}
        />
      </ThemeProvider>,
    );
    expect(screen.getByText('Not measured')).toBeVisible();
    expect(screen.queryByText('0 ms')).not.toBeInTheDocument();
    expect(screen.getByText('0')).toBeVisible();
  });

  it('includes a warning cue for a warning value even when the whole tile is neutral', () => {
    render(
      <ThemeProvider locale="en">
        <DiagnosticsStatusTile
          tile={{ id: 'encoder', title: 'Encoder', value: '18.4 ms', valueTone: 'warn' }}
        />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText('Caution. Encoder: 18.4 ms')).toHaveAttribute(
      'data-tone',
      'neutral',
    );
    expect(document.querySelector('.diag-tile-severity')).toHaveAttribute('data-tone', 'warn');
  });
});

describe('Diagnostics native ledger aliases', () => {
  it.each([
    'diagnostics-live-degraded-collapsed',
    'diagnostics-live-degraded-expanded',
    'diagnostics-degraded',
  ])('retains source identities for %s', (scenario) => {
    expect(isLedgerScenario(scenario)).toBe(true);
    expect(createLedgerSession(scenario).entries.map((entry) => entry.entryId)).toEqual([
      'rec.audio.degraded',
      'rec.gpu.contention',
    ]);
  });
  it.each([
    'diagnostics-live-after-stop-collapsed',
    'diagnostics-live-after-stop-expanded',
    'diagnostics-after-stop',
  ])('initializes frozen evidence for %s', (scenario) => {
    const session = createLedgerSession(scenario);
    expect(session.phase).toBe('stopped');
    expect(session.entries).toHaveLength(2);
    expect(session.entries.every((entry) => !entry.active)).toBe(true);
  });
});
