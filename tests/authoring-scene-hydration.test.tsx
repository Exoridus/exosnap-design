import { Component, type ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument, encodeShare } from '../src/inspector/format';
import type { DesignDocument } from '../src/inspector/types';
import { DEVELOPMENT_REFERENCE } from '../src/targets/developmentReference';
import { ScenarioComposition } from '../src/workflows/ScenarioComposition';
import { Workbench } from '../src/workflows/Workbench';

const storage = vi.hoisted(() => ({
  data: new Map<string, unknown>(),
  download: undefined as Blob | undefined,
}));
vi.mock('idb-keyval', () => ({
  get: vi.fn(async (key: string) => storage.data.get(key)),
  set: vi.fn(async (key: string, value: unknown) => {
    storage.data.set(key, structuredClone(value));
  }),
  del: vi.fn(async (key: string) => {
    storage.data.delete(key);
  }),
  update: vi.fn(async (key: string, updater: (value: unknown) => unknown) => {
    storage.data.set(key, structuredClone(updater(storage.data.get(key))));
  }),
}));
vi.mock('../src/inspector/capture', async (original) => ({
  ...(await original<typeof import('../src/inspector/capture')>()),
  downloadBlob: (blob: Blob) => {
    storage.download = blob;
  },
}));

const storyId = 'windows-application--live';
const draftKey = `exosnap-design:v1:draft:${storyId}`;
const recoveryKey = `exosnap-design:v1:recovery:${storyId}`;

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  storage.data.clear();
  storage.download = undefined;
  window.history.replaceState(null, '', '/');
});
afterEach(() => window.history.replaceState(null, '', '/'));

class RenderBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <div>Studio failed to render</div> : this.props.children;
  }
}

function Fixture({ edit = false }: { edit?: boolean }) {
  return (
    <RenderBoundary>
      <Workbench navigation globals={{ locale: 'en', edit }}>
        <ScenarioComposition scene={{ surface: 'record', scenario: 'ready' }} />
      </Workbench>
    </RenderBoundary>
  );
}

function productDocument(scenario = 'totally-unregistered-recording'): DesignDocument {
  return {
    ...createDocument(storyId, { locale: 'en' }),
    name: 'Preserved product draft',
    composition: 'product',
    scene: { surface: 'record', scenario },
  };
}

async function readDownload(): Promise<string> {
  await waitFor(() => expect(storage.download).toBeDefined());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsText(storage.download!);
  });
}

async function exportDocument(): Promise<DesignDocument> {
  storage.download = undefined;
  fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
  fireEvent.click(screen.getByRole('button', { name: 'Export JSON' }));
  return JSON.parse(await readDownload()) as DesignDocument;
}

async function settleAutosave() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 550));
  });
}

describe('portable scene hydration and recovery', () => {
  it('reports an unsupported shared scene and preserves both the link and an existing saved draft', async () => {
    const original = JSON.stringify(productDocument('paused'), null, 2);
    storage.data.set(draftKey, original);
    const hash = encodeShare(productDocument());
    window.history.replaceState(null, '', hash);
    render(<Fixture />);

    const status = await screen.findByRole('status', { name: 'Studio status' });
    expect(status).toHaveTextContent('Shared design could not be opened');
    expect(status).toHaveTextContent('record/totally-unregistered-recording');
    expect(window.location.hash).toBe(hash);
    fireEvent.click(await screen.findByRole('button', { name: 'Download original draft' }));
    expect(await readDownload()).toBe(original);
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.change(screen.getByLabelText('Experiment name'), {
      target: { value: 'Separate recoverable work' },
    });
    await settleAutosave();
    expect(storage.data.get(draftKey)).toBe(original);
    const exported = await exportDocument();
    expect(exported.scene).toEqual({ surface: 'record', scenario: 'ready' });
    expect(exported.sources?.['recorder.root'].source).toContain('RecordPage.qml');
  });

  it.each([false, true])(
    'protects an unsupported saved draft before rendering its scene (starts in Lab=%s)',
    async (edit) => {
      const original = JSON.stringify(productDocument(), null, 2);
      storage.data.set(draftKey, original);
      render(<Fixture edit={edit} />);
      if (!edit) {
        const open = await screen.findByRole('button', { name: /Open in Lab|Reopen Lab draft/ });
        await waitFor(() => expect(open).toBeEnabled());
        fireEvent.click(open);
      }

      const retry = await screen.findByRole('button', { name: 'Retry saved draft' });
      expect(screen.queryByText('Studio failed to render')).not.toBeInTheDocument();
      fireEvent.click(retry);
      expect(await screen.findByRole('status', { name: 'Studio status' })).toHaveTextContent(
        'Saved draft could not be restored',
      );
      fireEvent.click(screen.getByRole('button', { name: 'Download original draft' }));
      expect(await readDownload()).toBe(original);
      fireEvent.change(screen.getByLabelText('Experiment name'), {
        target: { value: 'Work while original is protected' },
      });
      await settleAutosave();
      expect(storage.data.get(draftKey)).toBe(original);
      expect(screen.getByRole('button', { name: 'Retry saved draft' })).toBeEnabled();
    },
  );

  it('keeps an unsupported recovery copy downloadable without offering a broken restore', async () => {
    const original = JSON.stringify(productDocument(), null, 2);
    localStorage.setItem(recoveryKey, original);
    render(<Fixture edit />);

    const recovery = await screen.findByRole('status', { name: 'Draft recovery' });
    expect(recovery).toHaveTextContent('A recovery copy could not be opened');
    expect(screen.queryByRole('button', { name: 'Restore recovery' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Download recovery' }));
    expect(await readDownload()).toBe(original);
    await settleAutosave();
    expect(localStorage.getItem(recoveryKey)).toBe(original);
    expect(storage.data.has(draftKey)).toBe(false);
    expect(screen.queryByText('Studio failed to render')).not.toBeInTheDocument();
  });

  it('rejects an unsupported saved experiment without replacing the current Lab document', async () => {
    const unsupported = productDocument();
    storage.data.set('exosnap-design:v1:experiments', [
      {
        id: `${storyId}:${unsupported.name}`,
        storyId,
        name: unsupported.name,
        savedAt: '2026-12-01T10:00:00.000Z',
        document: unsupported,
      },
    ]);
    render(<Fixture edit />);
    await screen.findByRole('option', { name: unsupported.name });
    const before = await exportDocument();
    fireEvent.change(screen.getByLabelText('Open saved experiment'), {
      target: { value: `${storyId}:${unsupported.name}` },
    });
    expect(await screen.findByRole('status', { name: 'Studio status' })).toHaveTextContent(
      'record/totally-unregistered-recording',
    );
    expect(screen.queryByText('Studio failed to render')).not.toBeInTheDocument();
    expect(await exportDocument()).toEqual(before);
  });

  it('enriches a source-free development draft only after reopening its own scene and view', async () => {
    const draft: DesignDocument = {
      ...createDocument(storyId, {
        locale: 'en',
        theme: 'light',
        width: 480,
        height: 360,
      }),
      name: 'Source-free development draft',
      composition: 'product',
      scene: { surface: 'setup', scenario: 'v012-install-prerequisite' },
      development: DEVELOPMENT_REFERENCE,
    };
    storage.data.set(draftKey, JSON.stringify(draft));
    render(<Fixture />);
    const reopen = await screen.findByRole('button', { name: 'Reopen Lab draft' });
    expect(document.querySelector('[data-editable-id="recorder.root"]')).toBeInTheDocument();
    expect(screen.queryByText('v0.12 development')).not.toBeInTheDocument();
    expect(JSON.parse(String(storage.data.get(draftKey)))).toEqual(draft);
    fireEvent.click(reopen);
    await waitFor(() =>
      expect(document.querySelector('[data-editable-id="setup.root"]')).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(JSON.parse(String(storage.data.get(draftKey))).sources?.['setup.root']).toBeDefined(),
    );

    const exported = await exportDocument();
    expect(exported).toMatchObject({
      development: DEVELOPMENT_REFERENCE,
      scene: draft.scene,
      globals: draft.globals,
      sources: { 'setup.root': { source: expect.stringContaining('SetupMain.qml') } },
    });
    expect(exported.sources).not.toHaveProperty('recorder.root');
    expect(screen.getByRole('button', { name: /Undo/ })).toBeDisabled();
    await settleAutosave();
    expect(JSON.parse(String(storage.data.get(draftKey)))).toEqual(exported);
  });
});
