import { useState } from 'react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Button } from '../src/components';
import { Editable } from '../src/inspector/Editable';
import { StudioEditor } from '../src/inspector/StudioEditor';
import { createDocument } from '../src/inspector/format';
import { readDraftRecovery } from '../src/inspector/draftRecovery';
import type { DesignDocument, WorkspaceMode } from '../src/inspector/types';
import type { SavedExperiment } from '../src/inspector/persistence';

const storage = vi.hoisted(() => ({
  drafts: new Map<string, DesignDocument>(),
  experiments: [] as SavedExperiment[],
  holdNamedSave: undefined as Promise<void> | undefined,
  holdDiscard: undefined as Promise<void> | undefined,
  failDrafts: false,
}));

vi.mock('../src/inspector/persistence', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/inspector/persistence')>()),
  loadDraft: vi.fn(async (storyId: string) => structuredClone(storage.drafts.get(storyId))),
  saveDraft: vi.fn(async (document: DesignDocument, workspaceStoryId = document.storyId) => {
    if (storage.failDrafts) throw new Error('Storage temporarily denied');
    storage.drafts.set(workspaceStoryId, structuredClone(document));
  }),
  discardDraft: vi.fn(async (storyId: string) => {
    if (storage.holdDiscard) await storage.holdDiscard;
    storage.drafts.delete(storyId);
  }),
  listExperiments: vi.fn(async () => structuredClone(storage.experiments)),
  saveExperiment: vi.fn(async (document: DesignDocument) => {
    const snapshot = structuredClone(document);
    if (storage.holdNamedSave) await storage.holdNamedSave;
    const id = `${snapshot.storyId}:${snapshot.name}`;
    storage.experiments = [
      ...storage.experiments.filter((item) => item.id !== id),
      {
        id,
        name: snapshot.name,
        storyId: snapshot.storyId,
        savedAt: '2026-12-01T10:00:00.000Z',
        document: snapshot,
      },
    ];
    return structuredClone(storage.experiments);
  }),
}));

vi.mock('../src/targets/persistence', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/targets/persistence')>()),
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
  storage.drafts.clear();
  storage.experiments = [];
  storage.holdNamedSave = undefined;
  storage.holdDiscard = undefined;
  storage.failDrafts = false;
  localStorage.clear();
});

function saved(document: DesignDocument): SavedExperiment {
  return {
    id: `${document.storyId}:${document.name}`,
    name: document.name,
    storyId: document.storyId,
    savedAt: '2026-11-29T22:00:00.000Z',
    document: structuredClone(document),
  };
}

function Fixture({ storyId = 'first-story' }: { storyId?: string }) {
  const [workspace, setWorkspace] = useState<WorkspaceMode>('current');
  return (
    <StudioEditor
      storyId={storyId}
      workspace={workspace}
      onWorkspaceChange={setWorkspace}
      composition="custom"
    >
      <Editable id="frame" name="Frame" container layout="flex">
        <Editable id="capture" name="Capture button" component="Button">
          <Button>Capture</Button>
        </Editable>
      </Editable>
    </StudioEditor>
  );
}

describe('Studio preserves work at draft boundaries', () => {
  it('preserves a destination story recovery instead of journaling the outgoing Lab document there', async () => {
    storage.drafts.set('first-story', {
      ...createDocument('first-story'),
      composition: 'custom',
      name: 'First Lab design',
      overrides: { capture: { text: 'First story work' } },
    });
    const destination: DesignDocument = {
      ...createDocument('second-story'),
      composition: 'custom',
      name: 'Second saved design',
      overrides: { capture: { text: 'Second saved work' } },
    };
    const recovery: DesignDocument = {
      ...destination,
      name: 'Second recovery design',
      overrides: { capture: { text: 'Second interrupted work' } },
    };
    storage.drafts.set('second-story', destination);
    const recoveryKey = 'exosnap-design:v1:recovery:second-story';
    const originalBytes = JSON.stringify(recovery, null, 2);
    localStorage.setItem(recoveryKey, originalBytes);
    const mounted = render(<Fixture />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reopen Lab draft' }));
    await screen.findByRole('treeitem', { name: /Capture button/ });

    mounted.rerender(<Fixture storyId="second-story" />);

    const notice = await screen.findByRole('status', { name: 'Draft recovery' });
    expect(localStorage.getItem(recoveryKey)).toBe(originalBytes);
    expect(notice).toHaveTextContent('Second recovery design');
    expect(readDraftRecovery('second-story')?.storyId).toBe('second-story');
  });

  it('keeps edits and their recovery made while an earlier draft discard is pending', async () => {
    storage.drafts.set('first-story', {
      ...createDocument('first-story'),
      composition: 'custom',
      overrides: { capture: { text: 'Earlier draft' } },
    });
    let releaseDiscard = () => {};
    storage.holdDiscard = new Promise<void>((resolve) => {
      releaseDiscard = resolve;
    });
    render(<Fixture />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reopen Lab draft' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Capture button/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'New work after discard started' },
    });

    await act(async () => {
      releaseDiscard();
      await storage.holdDiscard;
    });

    expect(
      screen.getByRole('button', { name: 'New work after discard started' }),
    ).toBeInTheDocument();
    const recoverable = readDraftRecovery('first-story') ?? storage.drafts.get('first-story');
    expect(recoverable?.overrides.capture?.text).toBe('New work after discard started');
    fireEvent(window, new Event('pagehide'));
    await waitFor(() =>
      expect(storage.drafts.get('first-story')?.overrides.capture?.text).toBe(
        'New work after discard started',
      ),
    );
  });

  it('does not reset another story when an earlier story discard finishes', async () => {
    storage.drafts.set('first-story', {
      ...createDocument('first-story'),
      composition: 'custom',
      overrides: { capture: { text: 'Discard this first story' } },
    });
    storage.drafts.set('second-story', {
      ...createDocument('second-story'),
      composition: 'custom',
      overrides: { capture: { text: 'Keep second story' } },
    });
    let releaseDiscard = () => {};
    storage.holdDiscard = new Promise<void>((resolve) => {
      releaseDiscard = resolve;
    });
    const mounted = render(<Fixture />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reopen Lab draft' }));
    await screen.findByRole('button', { name: 'Discard draft' });
    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    mounted.rerender(<Fixture storyId="second-story" />);
    await screen.findByRole('button', { name: 'Keep second story' });

    await act(async () => {
      releaseDiscard();
      await storage.holdDiscard;
    });

    expect(screen.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'lab');
    expect(screen.getByRole('button', { name: 'Keep second story' })).toBeInTheDocument();
    expect(storage.drafts.get('second-story')?.overrides.capture?.text).toBe('Keep second story');
  });

  it('recovers an outgoing story edit after its IndexedDB write fails and the component reloads', async () => {
    const mounted = render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    const layer = await screen.findByRole('treeitem', { name: /Capture button/ });
    fireEvent.click(layer);
    storage.failDrafts = true;
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'Recover after failed outgoing save' },
    });
    mounted.rerender(<Fixture storyId="second-story" />);
    await act(async () => {});
    mounted.unmount();
    storage.failDrafts = false;
    render(<Fixture />);
    fireEvent.click(
      await screen.findByRole('button', { name: /^(Open in Lab|Reopen Lab draft)$/ }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Restore recovery' }));
    expect(
      await screen.findByRole('button', { name: 'Recover after failed outgoing save' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(storage.drafts.get('first-story')?.overrides.capture?.text).toBe(
        'Recover after failed outgoing save',
      ),
    );
  });

  it('preserves appearance-only changes before New from Current replaces the temporary draft', async () => {
    const named: DesignDocument = {
      ...createDocument('first-story'),
      composition: 'custom',
      name: 'Theme design',
    };
    const previous: DesignDocument = {
      ...named,
      globals: { ...named.globals, theme: 'light', width: 1400 },
    };
    storage.experiments = [saved(named)];
    storage.drafts.set('first-story', previous);
    render(<Fixture />);

    await screen.findByRole('button', { name: 'Reopen Lab draft' });
    fireEvent.click(screen.getByRole('button', { name: 'New from Current' }));

    await waitFor(() => expect(storage.experiments).toHaveLength(2));
    expect(storage.experiments[0].document.globals).toEqual(named.globals);
    expect(storage.experiments[1].document).toMatchObject({
      name: 'Theme design copy',
      globals: { theme: 'light', width: 1400 },
    });
    expect(screen.getByLabelText('Experiment name')).toHaveValue('Untitled experiment');
  });

  it('flushes the previous story before hydration clears its pending completed edit', async () => {
    const mounted = render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save experiment' })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole('treeitem', { name: /Capture button/ }));
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'Keep first story edit' },
    });

    mounted.rerender(<Fixture storyId="second-story" />);

    await waitFor(() =>
      expect(storage.drafts.get('first-story')?.overrides.capture?.text).toBe(
        'Keep first story edit',
      ),
    );
    expect(storage.drafts.get('second-story')?.overrides.capture?.text).not.toBe(
      'Keep first story edit',
    );
  });

  it('keeps later Lab edits when a delayed New from Current preservation save completes', async () => {
    const previous: DesignDocument = {
      ...createDocument('first-story'),
      composition: 'custom',
      name: 'Earlier design',
      overrides: { capture: { text: 'Earlier work' } },
    };
    storage.drafts.set('first-story', previous);
    let releaseSave = () => {};
    storage.holdNamedSave = new Promise<void>((resolve) => {
      releaseSave = resolve;
    });
    render(<Fixture />);
    await screen.findByRole('button', { name: 'Reopen Lab draft' });

    fireEvent.click(screen.getByRole('button', { name: 'New from Current' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reopen Lab draft' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Capture button/ }));
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'Newer work while saving' },
    });
    await act(async () => {
      releaseSave();
      await storage.holdNamedSave;
    });

    expect(screen.getByRole('button', { name: 'Newer work while saving' })).toBeInTheDocument();
    expect(screen.getByLabelText('Experiment name')).toHaveValue('Earlier design');
    expect(storage.experiments[0].document.overrides.capture.text).toBe('Earlier work');
    fireEvent(window, new Event('pagehide'));
    await waitFor(() =>
      expect(storage.drafts.get('first-story')?.overrides.capture?.text).toBe(
        'Newer work while saving',
      ),
    );
  });

  it('keeps an imported draft and Current workspace after an earlier preservation save finishes', async () => {
    const previous: DesignDocument = {
      ...createDocument('first-story'),
      composition: 'custom',
      name: 'Earlier design',
      overrides: { capture: { text: 'Earlier work' } },
    };
    const imported: DesignDocument = {
      ...previous,
      name: 'Imported design',
      overrides: { capture: { text: 'Keep imported work' } },
    };
    storage.drafts.set('first-story', previous);
    let releaseSave = () => {};
    storage.holdNamedSave = new Promise<void>((resolve) => {
      releaseSave = resolve;
    });
    render(<Fixture />);
    await screen.findByRole('button', { name: 'Reopen Lab draft' });
    fireEvent.click(screen.getByRole('button', { name: 'New from Current' }));

    fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
    fireEvent.click(screen.getByRole('button', { name: 'Import' }));
    fireEvent.change(screen.getByLabelText('Experiment JSON'), {
      target: { value: JSON.stringify(imported) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply import' }));
    fireEvent.click(screen.getByRole('button', { name: 'Current' }));
    await act(async () => {
      releaseSave();
      await storage.holdNamedSave;
    });

    expect(screen.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
    fireEvent.click(screen.getByRole('button', { name: 'Reopen Lab draft' }));
    expect(screen.getByRole('button', { name: 'Keep imported work' })).toBeInTheDocument();
    expect(screen.getByLabelText('Experiment name')).toHaveValue('Imported design');
    expect(storage.drafts.get('first-story')?.name).toBe('Imported design');
    expect(storage.experiments[0].document.overrides.capture.text).toBe('Earlier work');
  });
});
