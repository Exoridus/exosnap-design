import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DesignReplay } from '../src/inspector/DesignReplay';
import { builtinTargets } from '../src/targets/catalog';
import { AppShell } from '../src/windows/AppShell';

afterEach(() => vi.useRealTimers());

it('ends optional collection when a development application closes and requires a new request after reopening', () => {
  vi.useFakeTimers();
  const document = builtinTargets.find(
    (item) => item.document.scene?.scenario === 'v012-companion-running',
  )!.document;
  render(
    <DesignReplay document={{ ...document, globals: { ...document.globals, locale: 'en' } }}>
      <AppShell surface="diagnostics" scenario="v012-companion-running" />
    </DesignReplay>,
  );
  expect(screen.getByRole('switch', { name: 'In-depth diagnostics' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Close window' }));
  act(() => vi.advanceTimersByTime(600));
  fireEvent.click(screen.getByRole('button', { name: 'Open ExoSnap' }));
  expect(screen.getByRole('switch', { name: 'In-depth diagnostics' })).toHaveAttribute(
    'aria-checked',
    'false',
  );
  act(() => vi.advanceTimersByTime(6000));
  expect(screen.queryByRole('region', { name: 'Measurement sources' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('switch', { name: 'In-depth diagnostics' }));
  expect(screen.getByRole('region', { name: 'Measurement sources' })).toHaveTextContent('Starting');
});
