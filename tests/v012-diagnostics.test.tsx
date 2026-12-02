import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesignContext } from '../src/inspector/context';
import { createDocument } from '../src/inspector/format';
import { ThemeProvider } from '../src/tokens/theme';
import { Diagnostics } from '../src/windows/Auxiliary';

function fixture(
  scenario: string,
  adminPolicy: 'Without administrator rights' | 'Ask when enabled' = 'Ask when enabled',
  development = true,
) {
  const document = {
    ...createDocument('development-target', { locale: 'en' }),
    ...(development
      ? {
          development: {
            version: '0.12' as const,
            sourceCommit: '6eeebec5f805cac09e342285cc8f029ba61b2c6c',
          },
        }
      : {}),
  };
  return (
    <ThemeProvider locale="en">
      <DesignContext.Provider
        value={{
          document,
          enabled: false,
          selected: null,
          registry: new Map(),
          register: () => () => {},
          select: () => {},
          change: () => {},
          patch: () => {},
        }}
      >
        <Diagnostics scenario={scenario} adminPolicy={adminPolicy} />
      </DesignContext.Provider>
    </ThemeProvider>
  );
}

afterEach(() => vi.useRealTimers());

describe('v0.12 diagnostics development Targets', () => {
  it('discards companion state when its development source metadata is removed', () => {
    const view = render(fixture('v012-companion-running'));
    expect(screen.getByRole('region', { name: 'Measurement sources' })).toBeVisible();
    view.rerender(fixture('v012-companion-running', 'Ask when enabled', false));
    expect(screen.getByRole('switch', { name: 'In-depth diagnostics' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.queryByRole('region', { name: 'Measurement sources' })).not.toBeInTheDocument();
  });
  it('does not interpret a development companion scene without development metadata', () => {
    render(fixture('v012-companion-declined', 'Ask when enabled', false));
    expect(screen.getByRole('switch', { name: 'In-depth diagnostics' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.queryByText('Administrator approval declined')).not.toBeInTheDocument();
  });

  it('keeps ordinary recording measurements available without privileged collection', () => {
    vi.useFakeTimers();
    render(fixture('v012-companion-off', 'Without administrator rights'));
    fireEvent.click(screen.getByRole('switch', { name: 'In-depth diagnostics' }));
    const sources = screen.getByRole('region', { name: 'Measurement sources' });
    expect(sources).toHaveTextContent('Privileged diagnostics off');
    expect(screen.getByRole('region', { name: 'Live pipeline' })).toBeVisible();
    expect(document.querySelector('[data-diagnostic-tile="dpc-isr"]')).toHaveTextContent('—');
    expect(document.querySelector('[data-diagnostic-tile="dpc-isr"]')).not.toHaveTextContent(
      '210 µs',
    );
    act(() => vi.advanceTimersByTime(6000));
    expect(sources).toHaveTextContent('Privileged diagnostics off');
  });

  it('retries declined approval only after off/on and waits for a sample before reporting measurement', () => {
    vi.useFakeTimers();
    render(fixture('v012-companion-declined'));
    const toggle = screen.getByRole('switch', { name: 'In-depth diagnostics' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('region', { name: 'Measurement sources' })).toHaveTextContent(
      'Administrator approval declined',
    );
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(screen.getByRole('region', { name: 'Measurement sources' })).toHaveTextContent(
      'Starting',
    );
    expect(document.querySelector('[data-diagnostic-tile="dpc-isr"]')).not.toHaveTextContent(
      '210 µs',
    );
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole('region', { name: 'Measurement sources' })).toHaveTextContent(
      'Waiting for kernel trace data',
    );
    act(() => vi.advanceTimersByTime(600));
    const source = within(screen.getByRole('region', { name: 'Measurement sources' })).getByText(
      'DPC / ISR',
    ).parentElement;
    expect(source).toHaveTextContent('Measuring');
    expect(document.querySelector('[data-diagnostic-tile="dpc-isr"]')).toHaveTextContent('210 µs');
    expect(screen.getByRole('region', { name: 'Live pipeline' })).toBeVisible();
  });

  it('blocks re-enabling while the companion stops and clears privileged readings immediately', () => {
    vi.useFakeTimers();
    render(fixture('v012-companion-running'));
    const toggle = screen.getByRole('switch', { name: 'In-depth diagnostics' });
    fireEvent.click(toggle);
    expect(toggle).toBeDisabled();
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByRole('region', { name: 'Measurement sources' })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(600));
    expect(toggle).toBeEnabled();
    expect(screen.getByRole('region', { name: 'Live pipeline' })).toBeVisible();
  });

  it.each([
    ['v012-companion-missing', 'Requires a verified ExoSnap package in a protected folder'],
    ['v012-companion-failed', 'Diagnostics companion stopped or incompatible'],
    ['v012-companion-waiting', 'Waiting for kernel trace data'],
  ])('keeps %s distinct from usable trace data', (scenario, reason) => {
    render(fixture(scenario));
    expect(screen.getByRole('region', { name: 'Measurement sources' })).toHaveTextContent(reason);
    expect(document.querySelector('[data-diagnostic-tile="dpc-isr"]')).toHaveTextContent(
      'DPC/ISR trace is not reporting',
    );
    expect(document.querySelector('[data-diagnostic-tile="dpc-isr"]')).not.toHaveTextContent(
      '210 µs',
    );
    expect(screen.getByRole('region', { name: 'Live pipeline' })).toBeVisible();
  });

  it('stops collection when the administrator preference changes without turning off core measurement', () => {
    vi.useFakeTimers();
    const view = render(fixture('v012-companion-running'));
    view.rerender(fixture('v012-companion-running', 'Without administrator rights'));
    const toggle = screen.getByRole('switch', { name: 'In-depth diagnostics' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toBeDisabled();
    expect(document.querySelector('[data-diagnostic-tile="dpc-isr"]')).not.toHaveTextContent(
      '210 µs',
    );
    act(() => vi.advanceTimersByTime(600));
    expect(toggle).toBeEnabled();
    expect(screen.getByRole('region', { name: 'Measurement sources' })).toHaveTextContent(
      'Privileged diagnostics off',
    );
    view.rerender(fixture('v012-companion-running', 'Ask when enabled'));
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('region', { name: 'Measurement sources' })).toHaveTextContent(
      'Privileged diagnostics off',
    );
  });
});
