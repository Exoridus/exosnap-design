import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LedgerCard, type LedgerCardProps } from '../src/components/LedgerCard';
import { ThemeProvider } from '../src/tokens/theme';

const entry: LedgerCardProps = {
  entryId: 'fixture.frame-delay',
  title: 'Frame budget exceeded',
  summary: 'A synthetic frame exceeded the local fixture budget.',
  active: true,
  count: 3,
  firstSeenText: '12:00:04',
  lastSeenText: '4 s ago',
  worstText: '18.4 ms',
  budgetText: '16.67 ms budget',
  totalActiveText: '2 s',
  occurrences: [
    { startMs: 4089, text: '00:04.089' },
    { startMs: 8004, text: '00:08.004' },
  ],
  logExcerpt: '[warning] Video: Frame delayed · 18.4 ms',
  compensation: 'The prior frame was held in this fixture.',
  fixId: 'fixture.reduce-load',
  fixLabel: 'Settle fixture',
};

function fixture(props: Partial<LedgerCardProps> = {}, locale: 'en' | 'de' = 'en') {
  return (
    <ThemeProvider locale={locale}>
      <LedgerCard {...entry} {...props} />
    </ThemeProvider>
  );
}

describe('LedgerCard native evidence contract', () => {
  it('exposes one collapsed control and composes caller-formatted active evidence', () => {
    render(fixture());
    const header = screen.getByRole('button', { name: 'Warning. Frame budget exceeded' });
    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(header).toHaveAccessibleDescription(
      '3× observed · first 12:00:04 · active for 2 s · worst 18.4 ms / 16.67 ms budget',
    );
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByText(entry.summary)).not.toBeInTheDocument();
    expect(screen.getByText('now')).toBeVisible();
    expect(screen.queryByText('quiet')).not.toBeInTheDocument();
  });

  it('uses the last observation for settled entries and hides the quiet badge only when expanded', async () => {
    const user = userEvent.setup();
    render(fixture({ active: false }));
    const header = screen.getByRole('button', { name: 'Warning. Frame budget exceeded' });
    expect(header).toHaveAccessibleDescription(
      '3× observed · first 12:00:04 · last 4 s ago · worst 18.4 ms / 16.67 ms budget',
    );
    expect(screen.getByText('quiet')).toBeVisible();
    await user.click(header);
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(entry.summary)).toBeVisible();
    expect(screen.queryByText('quiet')).not.toBeInTheDocument();
    expect(screen.queryByText('now')).not.toBeInTheDocument();
  });

  it('supports Space without Enter and keeps independent evidence actions reachable', async () => {
    const user = userEvent.setup();
    render(fixture());
    const header = screen.getByRole('button', { name: 'Warning. Frame budget exceeded' });
    await user.tab();
    expect(header).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(header).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard(' ');
    expect(header).toHaveAttribute('aria-expanded', 'true');
    await user.tab();
    expect(screen.getByRole('button', { name: '00:04.089' })).toHaveFocus();
    expect(header).toHaveAttribute('aria-expanded', 'true');
    header.focus();
    await user.keyboard(' ');
    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(header).toHaveFocus();
  });

  it('emits exact occurrence, log and fix identifiers without collapsing the card', async () => {
    const user = userEvent.setup();
    const onOpenAt = vi.fn(),
      onShowInLog = vi.fn(),
      onAssistedFix = vi.fn();
    render(fixture({ defaultExpanded: true, onOpenAt, onShowInLog, onAssistedFix }));
    await user.click(screen.getByRole('button', { name: '00:08.004' }));
    expect(onOpenAt).toHaveBeenCalledExactlyOnceWith(8004);
    await user.click(screen.getByRole('button', { name: 'Show in log' }));
    expect(onShowInLog).toHaveBeenCalledExactlyOnceWith('fixture.frame-delay');
    await user.click(screen.getByRole('button', { name: 'Settle fixture' }));
    expect(onAssistedFix).toHaveBeenCalledExactlyOnceWith('fixture.reduce-load');
    expect(screen.getByRole('button', { name: 'Warning. Frame budget exceeded' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('retains independent log disclosure state while the outer card collapses and reopens', async () => {
    const user = userEvent.setup();
    render(fixture({ defaultExpanded: true }));
    const header = screen.getByRole('button', { name: 'Warning. Frame budget exceeded' });
    const toggle = screen.getByRole('button', { name: 'Log excerpt' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(entry.logExcerpt!)).not.toBeInTheDocument();
    await user.click(toggle);
    expect(screen.getByText(entry.logExcerpt!)).toBeVisible();
    expect(header).toHaveAttribute('aria-expanded', 'true');
    await user.click(header);
    expect(screen.queryByText(entry.logExcerpt!)).not.toBeInTheDocument();
    await user.click(header);
    expect(screen.getByRole('button', { name: 'Log excerpt' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByText(entry.logExcerpt!)).toBeVisible();
  });

  it('omits empty optional facts, evidence and actions', async () => {
    const user = userEvent.setup();
    render(
      fixture({
        active: false,
        count: 1,
        firstSeenText: '',
        lastSeenText: '',
        worstText: '',
        summary: '',
        occurrences: [],
        logExcerpt: '',
        compensation: '',
        fixId: '',
        fixLabel: '',
      }),
    );
    const header = screen.getByRole('button', { name: 'Warning. Frame budget exceeded' });
    expect(header).toHaveAccessibleDescription('1× observed');
    await user.click(header);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByText(/Compensation:/)).not.toBeInTheDocument();
  });

  it('uses native German surrounding words without reformatting supplied fragments', () => {
    render(fixture({ defaultExpanded: true, title: 'Framebudget überschritten' }, 'de'));
    const header = screen.getByRole('button', { name: 'Warnung. Framebudget überschritten' });
    expect(header).toHaveAccessibleDescription(
      '3× beobachtet · erste 12:00:04 · aktiv seit 2 s · schlechtester Wert 18.4 ms / 16.67 ms budget',
    );
    expect(screen.getByRole('button', { name: 'Log-Auszug' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Im Log anzeigen' })).toBeVisible();
  });

  it('allows a caller to control expansion without creating a competing internal state', async () => {
    const user = userEvent.setup(),
      onExpandedChange = vi.fn();
    const view = render(fixture({ expanded: false, onExpandedChange }));
    const header = screen.getByRole('button', { name: 'Warning. Frame budget exceeded' });
    await user.click(header);
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(header).toHaveAttribute('aria-expanded', 'false');
    view.rerender(fixture({ expanded: true, onExpandedChange }));
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(screen.getByRole('region', { name: 'Frame budget exceeded evidence' })).getByText(
        entry.summary,
      ),
    ).toBeVisible();
  });

  it('preserves expanded evidence and the log disclosure when a stable row receives updated measurements', async () => {
    const user = userEvent.setup();
    const view = render(fixture({ defaultExpanded: true }));
    await user.click(screen.getByRole('button', { name: 'Log excerpt' }));
    view.rerender(fixture({ active: false, count: 4, lastSeenText: '0 s ago' }));
    const header = screen.getByRole('button', { name: 'Warning. Frame budget exceeded' });
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(header).toHaveAccessibleDescription(/4× observed.*last 0 s ago/);
    expect(screen.getByRole('button', { name: 'Log excerpt' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByText(entry.logExcerpt!)).toBeVisible();
  });
});
