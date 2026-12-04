import { fireEvent, render, screen } from '@testing-library/react';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { DesignReplay } from '../src/inspector/DesignReplay';
import { builtinTargets } from '../src/targets/catalog';
import { ScenarioComposition } from '../src/workflows/ScenarioComposition';

beforeAll(() =>
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  ),
);
afterAll(() => vi.unstubAllGlobals());

it.each([
  [480, 360],
  [640, 420],
])('keeps the exported %i × %i canvas while the live installer changes state', (width, height) => {
  const original = builtinTargets.find(
    (item) => item.id === 'builtin:setup:v012-install-prerequisite',
  )!.document;
  const document = {
    ...original,
    globals: { ...original.globals, width, height, locale: 'en' as const },
  };
  render(
    <DesignReplay document={document}>
      <ScenarioComposition scene={document.scene!} />
    </DesignReplay>,
  );
  expect(screen.getByTestId('design-replay')).toHaveStyle({
    width: `${width}px`,
    height: `${height}px`,
  });
  fireEvent.click(screen.getByRole('button', { name: 'Install' }));
  expect(screen.getByRole('progressbar')).toBeVisible();
  expect(screen.getByTestId('design-replay')).toHaveStyle({
    width: `${width}px`,
    height: `${height}px`,
  });
});
