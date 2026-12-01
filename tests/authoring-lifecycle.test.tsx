import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../src/components';
import { Editable } from '../src/inspector/Editable';
import { createDocument } from '../src/inspector/format';
import type { DesignDocument } from '../src/inspector/types';
import { Workbench } from '../src/workflows/Workbench';
import { useEnvironment } from '../src/workflows/environment';
import { AppShell } from '../src/windows/AppShell';

const storage = vi.hoisted(() => ({
  data: new Map<string, unknown>(),
  delayedDraft: undefined as Promise<unknown> | undefined,
  failDraft: false,
  download: undefined as Blob | undefined,
}));
vi.mock('idb-keyval', () => ({
  get: vi.fn(async (key: string) => {
    if (key.includes(':draft:')) {
      if (storage.failDraft) throw new Error('Storage temporarily unavailable');
      if (storage.delayedDraft) return storage.delayedDraft;
    }
    return storage.data.get(key);
  }),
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
vi.mock('../src/inspector/capture', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/inspector/capture')>()),
  downloadBlob: (blob: Blob) => {
    storage.download = blob;
  },
}));

const draftKey = 'exosnap-design:v1:draft:test-runtime';
const targetKey = 'exosnap-design:v1:targets';
beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  storage.data.clear();
  storage.delayedDraft = undefined;
  storage.failDraft = false;
  storage.download = undefined;
});

function savedDocument(): DesignDocument {
  return {
    ...createDocument('test-runtime', { locale: 'en', width: 1280, height: 800 }),
    name: 'Preserved layout',
    composition: 'custom',
    scene: { surface: 'custom-main', scenario: 'default' },
    sources: {
      frame: { name: 'Frame' },
      capture: {
        name: 'Capture button',
        component: 'Button',
        parentId: 'frame',
        source: 'Button.qml',
      },
    },
    overrides: { capture: { text: 'Recovered label' } },
  };
}

function RuntimeControls() {
  const environment = useEnvironment();
  const [detail, setDetail] = useState(false);
  return (
    <Editable id="frame" name="Frame" container layout="flex">
      <Editable id="capture" name="Capture button" component="Button" source="Button.qml">
        <Button>Capture</Button>
      </Editable>
      <button
        onClick={() => {
          environment.setReference('custom-advanced', 'preview');
          setDetail(true);
        }}
      >
        Navigate preview
      </button>
      <button onClick={() => environment.setGlobals({ theme: 'light' })}>
        Simulate appearance change
      </button>
      <button onClick={() => environment.setViewport(1600, 900)}>Simulate maximize</button>
      {detail && (
        <Editable id="preview-only" name="Transient detail" source="Preview.qml">
          Runtime detail
        </Editable>
      )}
    </Editable>
  );
}
function Fixture({ edit = false }: { edit?: boolean }) {
  return (
    <Workbench
      storyId="test-runtime"
      initialScene={{ surface: 'custom-main', scenario: 'default' }}
      globals={{ locale: 'en', edit }}
    >
      <RuntimeControls />
    </Workbench>
  );
}

async function settleDraft() {
  await act(async () => {});
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 550));
  });
}
async function exportDocument(): Promise<DesignDocument> {
  fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
  fireEvent.click(screen.getByRole('button', { name: 'Export JSON' }));
  expect(storage.download).toBeDefined();
  return JSON.parse(await readDownload()) as DesignDocument;
}
async function readDownload(): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsText(storage.download!);
  });
}

describe('saved document lifecycle', () => {
  it('hydrates a delayed saved draft even when Lab is opened before storage responds', async () => {
    const original = JSON.stringify(savedDocument());
    storage.data.set(draftKey, original);
    let resolveDraft!: (value: unknown) => void;
    storage.delayedDraft = new Promise((resolve) => {
      resolveDraft = resolve;
    });
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    await act(async () => {
      resolveDraft(original);
    });
    expect(await screen.findByRole('button', { name: 'Recovered label' })).toBeInTheDocument();
    await settleDraft();
    expect(JSON.parse(String(storage.data.get(draftKey)))).toEqual(savedDocument());
  });

  it('preserves a delayed saved draft when Studio appearance changes before Lab hydration', async () => {
    const original = JSON.stringify(savedDocument());
    storage.data.set(draftKey, original);
    let resolveDraft!: (value: unknown) => void;
    storage.delayedDraft = new Promise((resolve) => {
      resolveDraft = resolve;
    });
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.click(screen.getByRole('button', { name: 'View settings' }));
    fireEvent.change(screen.getByLabelText('Studio theme'), { target: { value: 'light' } });
    await act(async () => {
      resolveDraft(original);
    });
    await settleDraft();
    expect(JSON.parse(String(storage.data.get(draftKey)))).toEqual(savedDocument());
    expect(screen.getByRole('button', { name: 'Recovered label' })).toBeInTheDocument();
    expect(screen.getByLabelText('Studio theme')).toHaveValue('dark');
  });

  it('keeps unsupported saved bytes intact when merely visiting Lab', async () => {
    const original = JSON.stringify({ ...savedDocument(), version: 2 });
    storage.data.set(draftKey, original);
    render(<Fixture edit />);
    await settleDraft();
    expect(storage.data.get(draftKey)).toBe(original);
    expect(screen.getByRole('button', { name: 'Retry saved draft' })).toBeEnabled();
  });

  it('can retry a failed read without discarding its saved document', async () => {
    storage.data.set(draftKey, JSON.stringify(savedDocument()));
    storage.failDraft = true;
    render(<Fixture edit />);
    const retry = await screen.findByRole('button', { name: 'Retry saved draft' });
    storage.failDraft = false;
    fireEvent.click(retry);
    expect(await screen.findByRole('button', { name: 'Recovered label' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry saved draft' })).not.toBeInTheDocument();
  });

  it('exports original recovery data and replaces it only through the explicit recovery action', async () => {
    const original = JSON.stringify({ ...savedDocument(), version: 2 }, null, 2);
    storage.data.set(draftKey, original);
    render(<Fixture edit />);
    fireEvent.change(await screen.findByLabelText('Experiment name'), {
      target: { value: 'Recovered separately' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save experiment' }));
    await settleDraft();
    expect(storage.data.get(draftKey)).toBe(original);
    expect(storage.data.get('exosnap-design:v1:experiments')).toEqual([
      expect.objectContaining({ name: 'Recovered separately' }),
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Download saved draft' }));
    await waitFor(() => expect(storage.download).toBeDefined());
    expect(await readDownload()).toBe(original);
    fireEvent.click(screen.getByRole('button', { name: 'Replace saved draft' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Retry saved draft' })).not.toBeInTheDocument(),
    );
    expect(JSON.parse(String(storage.data.get(draftKey)))).toMatchObject({
      version: 1,
      name: 'Recovered separately',
    });
  });

  it('keeps Lab exports, stored design and named-save state unchanged by preview activity', async () => {
    storage.data.set(draftKey, JSON.stringify(savedDocument()));
    render(<Fixture />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reopen Lab draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save experiment' }));
    await waitFor(() =>
      expect(document.querySelector('.studio-draft-status')).toHaveTextContent(
        'Named experiment saved',
      ),
    );
    const before = await exportDocument();
    await settleDraft();
    const storedBefore = storage.data.get(draftKey);
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Authoring toolbar' })).getByRole('button', {
        name: 'Preview',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Navigate preview' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simulate appearance change' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simulate maximize' }));
    expect(screen.getByText('Runtime detail')).toBeInTheDocument();
    await settleDraft();
    expect(await exportDocument()).toEqual(before);
    expect(storage.data.get(draftKey)).toBe(storedBefore);
    expect(document.querySelector('.studio-draft-status')).toHaveTextContent(
      'Named experiment saved',
    );
  });

  it('exports the saved Target snapshot after operating its preview', async () => {
    const snapshot = savedDocument();
    storage.data.set(targetKey, [
      {
        id: 'test-runtime:Preserved layout',
        savedAt: '2026-12-01T10:00:00.000Z',
        document: snapshot,
      },
    ]);
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
    await screen.findByRole('option', { name: /Preserved layout/ });
    fireEvent.change(screen.getByLabelText('Open saved target'), {
      target: { value: 'test-runtime:Preserved layout' },
    });
    const before = await exportDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Navigate preview' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simulate appearance change' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simulate maximize' }));
    expect(await exportDocument()).toEqual(before);
    expect((storage.data.get(targetKey) as { document: DesignDocument }[])[0].document).toEqual(
      snapshot,
    );
  });

  it('reopens the independent Lab draft when leaving Targets through the Lab tab', async () => {
    const target = savedDocument();
    storage.data.set(targetKey, [
      {
        id: 'test-runtime:Preserved layout',
        savedAt: '2026-12-01T10:00:00.000Z',
        document: target,
      },
    ]);
    storage.data.set(
      draftKey,
      JSON.stringify({
        ...target,
        name: 'Independent Lab work',
        overrides: { capture: { text: 'Lab remains separate' } },
      }),
    );
    render(<Fixture />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reopen Lab draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
    fireEvent.change(screen.getByLabelText('Open saved target'), {
      target: { value: 'test-runtime:Preserved layout' },
    });
    expect(screen.getByRole('button', { name: 'Recovered label' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Lab' }));
    expect(await screen.findByRole('button', { name: 'Lab remains separate' })).toBeInTheDocument();
    expect(screen.getByLabelText('Experiment name')).toHaveValue('Independent Lab work');
  });

  it('records an explicit Studio appearance change as one reversible authoring action', async () => {
    storage.data.set(draftKey, JSON.stringify(savedDocument()));
    render(<Fixture />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reopen Lab draft' }));
    fireEvent.change(screen.getByLabelText('Studio theme'), { target: { value: 'light' } });
    expect(screen.getByRole('button', { name: '↶ Undo' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: '↶ Undo' }));
    expect(screen.getByLabelText('Studio theme')).toHaveValue('dark');
    fireEvent.click(screen.getByRole('button', { name: '↷ Redo' }));
    expect(screen.getByLabelText('Studio theme')).toHaveValue('light');
  });

  it('leaves navigation unpersisted until an author edits that reproduction context', async () => {
    render(
      <Workbench navigation globals={{ locale: 'en' }}>
        <AppShell />
      </Workbench>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save as Target' })).toBeEnabled(),
    );
    const before = await exportDocument();
    fireEvent.change(screen.getByLabelText('Product surface'), { target: { value: 'edit' } });
    fireEvent.change(screen.getByLabelText('Product scenario'), {
      target: { value: 'edit-media' },
    });
    expect((await exportDocument()).scene).toEqual(before.scene);
    fireEvent.click(await screen.findByRole('treeitem', { name: /Timeline toolbar/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Gap' }), {
      target: { value: '24' },
    });
    fireEvent.blur(screen.getByRole('textbox', { name: 'Gap' }));
    const authored = await exportDocument();
    expect(authored.scene).toEqual({ surface: 'edit', scenario: 'edit-media' });
    expect(authored.sources?.['editor.toolbar'].source).toContain('EditPage.qml');
  });
});
