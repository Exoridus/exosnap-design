import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ScenarioComposition } from '../src/workflows/ScenarioComposition';
import { ThemeProvider } from '../src/tokens/theme';

describe('released Logs scene initialization', () => {
  it.each([
    { locale: 'en' as const, empty: 'No matching entries', copy: 'Copy' },
    { locale: 'de' as const, empty: 'Keine passenden Einträge', copy: 'Kopieren' },
  ])('renders the empty scene without default rows in $locale', ({ locale, empty, copy }) => {
    render(
      <ThemeProvider locale={locale}>
        <ScenarioComposition scene={{ surface: 'logs', scenario: 'empty' }} />
      </ThemeProvider>,
    );
    expect(within(screen.getByRole('log')).getByText(empty)).toBeVisible();
    expect(screen.queryByText('ExoSnap 0.11.0 initialized')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy })).toBeDisabled();
  });

  it('filters and copies the source-defined long warning without replacing its content', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <ScenarioComposition scene={{ surface: 'logs', scenario: 'long-message' }} />
      </ThemeProvider>,
    );
    const message =
      'Output folder validation returned a long recoverable warning with enough detail ' +
      'to wrap across the log surface while remaining selectable and copyable: ' +
      '<output folder>/Very/Long/Path/That/Still/Needs/To/Be/Readable';
    const log = screen.getByRole('log');
    expect(within(log).getByText(message)).toBeVisible();
    expect(within(log).getByText('14:22:31.123')).toBeVisible();
    expect(within(log).getByText('CaptureTargetDiscovery')).toBeVisible();
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Area' }),
      'CaptureTargetDiscovery',
    );
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(await navigator.clipboard.readText()).toBe(
      `14:22:31.123 [warning] CaptureTargetDiscovery: ${message}`,
    );
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'unmatched query');
    expect(within(log).getByText('No matching entries')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copied' })).toBeDisabled();
  });
});
