import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument, decodeShare } from '../src/inspector/format';
import type { DesignDocument } from '../src/inspector/types';
import { DEVELOPMENT_REFERENCE } from '../src/targets/developmentReference';
import { ScenarioComposition } from '../src/workflows/ScenarioComposition';
import { Workbench } from '../src/workflows/Workbench';

const storage = vi.hoisted(() => ({ draft: undefined as DesignDocument | undefined }));
vi.mock('../src/inspector/persistence', async (original) => ({
  ...(await original<typeof import('../src/inspector/persistence')>()),
  loadDraft: vi.fn(async () => storage.draft),
  saveDraft: vi.fn(async () => {}),
  listExperiments: vi.fn(async () => []),
}));
vi.mock('../src/targets/persistence', async (original) => ({
  ...(await original<typeof import('../src/targets/persistence')>()),
  listTargets: vi.fn(async () => []),
}));
beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  storage.draft = undefined;
  window.history.replaceState(null, '', '/');
});

function share() {
  fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
  fireEvent.click(screen.getByRole('button', { name: /^Share$/ }));
  return decodeShare(window.location.hash);
}

describe('development scene authoring provenance', () => {
  it.each([false, true])(
    'captures the destination mappings in the existing scene transaction (prior surface override=%s)',
    async (editedSetup) => {
      storage.draft = {
        ...createDocument('windows-application--live', {
          locale: 'en',
          theme: 'light',
          width: 480,
          height: 300,
        }),
        name: 'Develop a workflow',
        composition: 'product',
        scene: { surface: 'setup', scenario: 'v012-install' },
        development: DEVELOPMENT_REFERENCE,
        sources: {
          'setup.root': { name: 'SetupMain', source: 'apps/setup/quick/SetupMain.qml' },
        },
        overrides: editedSetup ? { 'setup.root': { style: { padding: 18 } } } : {},
      };
      render(
        <Workbench navigation globals={{ locale: 'en', edit: true }}>
          <ScenarioComposition scene={{ surface: 'record', scenario: 'ready' }} />
        </Workbench>,
      );
      await waitFor(() =>
        expect(document.querySelector('[data-editable-id="setup.root"]')).toBeInTheDocument(),
      );
      const before = share();
      expect(screen.getByRole('button', { name: '↶ Undo' })).toBeDisabled();
      fireEvent.change(screen.getByLabelText('Product surface'), { target: { value: 'edit' } });
      await waitFor(() =>
        expect(document.querySelector('[data-editable-id="editor.workspace"]')).toBeInTheDocument(),
      );

      const after = share();
      expect(after).toMatchObject({
        development: DEVELOPMENT_REFERENCE,
        scene: { surface: 'edit', scenario: 'v012-project-ready' },
        globals: { ...before.globals, width: 1280, height: 800 },
        sources: {
          'editor.workspace': { source: 'app/quick/ExoSnap/Quick/EditPage.qml' },
        },
      });
      expect(after.overrides).toEqual(before.overrides);
      expect(after.sources).not.toHaveProperty('setup.header');
      if (editedSetup)
        expect(after.sources?.['setup.root']).toEqual(before.sources?.['setup.root']);
      else expect(after.sources).not.toHaveProperty('setup.root');

      for (let cycle = 0; cycle < 2; cycle++) {
        fireEvent.click(screen.getByRole('button', { name: '↶ Undo' }));
        expect(share()).toEqual(before);
        expect(screen.getByRole('button', { name: '↶ Undo' })).toBeDisabled();
        fireEvent.click(screen.getByRole('button', { name: '↷ Redo' }));
        expect(share()).toEqual(after);
        expect(screen.getByRole('button', { name: '↷ Redo' })).toBeDisabled();
      }

      fireEvent.click(
        within(screen.getByRole('group', { name: 'Authoring toolbar' })).getByRole('button', {
          name: 'Preview',
        }),
      );
      fireEvent.click(screen.getByRole('button', { name: /^Settings$/ }));
      await waitFor(() =>
        expect(document.querySelector('[data-editable-id="settings.root"]')).toBeInTheDocument(),
      );
      expect(share()).toEqual(after);
      fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
      fireEvent.change(screen.getByLabelText('Experiment name'), {
        target: { value: 'Renamed after preview navigation' },
      });
      const renamed = share();
      expect(renamed.scene).toEqual(after.scene);
      expect(renamed.globals).toEqual(after.globals);
      expect(renamed.sources).toEqual(after.sources);
      fireEvent.click(screen.getByRole('button', { name: 'View settings' }));
      fireEvent.change(screen.getByLabelText('Studio theme'), { target: { value: 'dark' } });
      fireEvent.click(screen.getByRole('button', { name: 'View settings' }));
      const themed = share();
      expect(themed.scene).toEqual(after.scene);
      expect(themed.globals).toEqual({ ...after.globals, theme: 'dark' });
      expect(themed.sources).toEqual(after.sources);
    },
  );

  it('retains the installer initializer and saved viewport after a runtime operation and rename', async () => {
    storage.draft = {
      ...createDocument('windows-application--live', {
        locale: 'en',
        theme: 'light',
        width: 480,
        height: 360,
      }),
      name: 'Installer prerequisite',
      composition: 'product',
      scene: { surface: 'setup', scenario: 'v012-install-prerequisite' },
      development: DEVELOPMENT_REFERENCE,
      sources: {
        'setup.root': { name: 'SetupMain', source: 'apps/setup/quick/SetupMain.qml' },
      },
    };
    render(
      <Workbench navigation globals={{ locale: 'en', edit: true }}>
        <ScenarioComposition scene={{ surface: 'record', scenario: 'ready' }} />
      </Workbench>,
    );
    await screen.findByRole('button', { name: /^Install$/ });
    const before = share();
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Authoring toolbar' })).getByRole('button', {
        name: 'Preview',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: /^Install$/ }));
    await waitFor(() =>
      expect(document.querySelector('[data-kind="setup"]')).toHaveAttribute(
        'data-page',
        'progress',
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.change(screen.getByLabelText('Experiment name'), {
      target: { value: 'Renamed while installing' },
    });
    const renamed = share();
    expect(renamed.scene).toEqual(before.scene);
    expect(renamed.globals).toEqual(before.globals);
    expect(renamed.sources).toEqual(before.sources);
    expect(renamed.development).toEqual(DEVELOPMENT_REFERENCE);
  });
});
