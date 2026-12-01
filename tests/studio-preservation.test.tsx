import { useState } from 'react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Button } from '../src/components';
import { Editable } from '../src/inspector/Editable';
import { StudioEditor } from '../src/inspector/StudioEditor';
import { createDocument } from '../src/inspector/format';
import { readDraftRecovery } from '../src/inspector/draftRecovery';
import type {
  DesignComposition,
  DesignDocument,
  DesignScene,
  WorkspaceMode,
} from '../src/inspector/types';
import type { SavedExperiment } from '../src/inspector/persistence';
import type { SavedTarget } from '../src/targets/persistence';

const storage = vi.hoisted(() => ({
  drafts: new Map<string, DesignDocument>(),
  experiments: [] as SavedExperiment[],
  targets: [] as SavedTarget[],
  holdDraftSave: undefined as Promise<void> | undefined,
  holdNamedSave: undefined as Promise<void> | undefined,
  holdDiscard: undefined as Promise<void> | undefined,
  failDrafts: false,
  namedWrites: Promise.resolve(),
}));

vi.mock('idb-keyval', async (importOriginal) => ({
  ...(await importOriginal<typeof import('idb-keyval')>()),
  update: vi.fn((key: string, transform: (value: unknown) => unknown) => {
    const write = storage.namedWrites.then(async () => {
      if (key !== 'exosnap-design:v1:experiments') throw new Error('Unexpected storage key');
      if (storage.holdNamedSave) await storage.holdNamedSave;
      storage.experiments = structuredClone(
        transform(structuredClone(storage.experiments)),
      ) as SavedExperiment[];
    });
    storage.namedWrites = write.catch(() => {});
    return write;
  }),
}));

vi.mock('../src/inspector/persistence', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/inspector/persistence')>()),
  loadDraft: vi.fn(async (storyId: string) => structuredClone(storage.drafts.get(storyId))),
  saveDraft: vi.fn(async (document: DesignDocument, workspaceStoryId = document.storyId) => {
    const snapshot = structuredClone(document);
    if (storage.holdDraftSave) await storage.holdDraftSave;
    if (storage.failDrafts) throw new Error('Storage temporarily denied');
    storage.drafts.set(workspaceStoryId, snapshot);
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
  listTargets: vi.fn(async () => structuredClone(storage.targets)),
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
  storage.targets = [];
  storage.holdDraftSave = undefined;
  storage.holdNamedSave = undefined;
  storage.holdDiscard = undefined;
  storage.failDrafts = false;
  storage.namedWrites = Promise.resolve();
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

function savedTarget(): SavedTarget {
  return {
    id: 'first-story:Target B',
    savedAt: '2026-12-01T10:00:00.000Z',
    document: {
      ...createDocument('first-story'),
      composition: 'custom',
      name: 'Target B',
      overrides: { capture: { text: 'Target B content' } },
      target: {
        status: 'proposed',
        originName: 'Target B',
        intent: 'Review the alternative design',
        acceptanceCriteria: [],
      },
    },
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

function SourcePreservationFixture() {
  const [workspace, setWorkspace] = useState<WorkspaceMode>('current');
  const [view, setView] = useState<{ scene: DesignScene; composition: DesignComposition }>({
    scene: { surface: 'settings', scenario: 'settings-standard' },
    composition: 'custom',
  });
  return (
    <StudioEditor
      storyId="first-story"
      workspace={workspace}
      onWorkspaceChange={(next) => {
        setWorkspace(next);
        if (next === 'current')
          setView({
            scene: { surface: 'settings', scenario: 'settings-standard' },
            composition: 'custom',
          });
      }}
      scene={view.scene}
      composition={view.composition}
      onRestoreDocument={(document) =>
        setView((previous) => ({
          scene: document.scene ?? previous.scene,
          composition: document.composition ?? previous.composition,
        }))
      }
      toolbarNavigation={
        <>
          <button
            type="button"
            onClick={() =>
              setView({ scene: { surface: 'record', scenario: 'ready' }, composition: 'product' })
            }
          >
            Show recorder scene
          </button>
          <button
            type="button"
            onClick={() =>
              setView({
                scene: { surface: 'edit', scenario: 'edit-media' },
                composition: 'product',
              })
            }
          >
            Show editor scene
          </button>
        </>
      }
    >
      {view.scene.surface === 'record' ? (
        <Editable
          id="record.root"
          name="Recorder root"
          source="app/quick/ExoSnap/Quick/RecordPage.qml"
          container
          layout="flex"
        >
          <Editable
            id="record.transport"
            name="Recorder transport"
            source="app/quick/ExoSnap/Quick/RecordTransportDock.qml"
            container
            layout="flex"
          >
            <Editable
              id="record.primary"
              name="Recorder action"
              source="app/quick/ExoSnap/Quick/Button.qml"
              component="Button"
            >
              <Button>Record</Button>
            </Editable>
          </Editable>
        </Editable>
      ) : view.scene.surface === 'edit' ? (
        <Editable
          id="editor.root"
          name="Editor root"
          source="app/quick/ExoSnap/Quick/EditPage.qml"
          container
          layout="flex"
        >
          <Editable
            id="editor.primary"
            name="Editor action"
            source="app/quick/ExoSnap/Quick/Button.qml"
            component="Button"
          >
            <Button>Export</Button>
          </Editable>
        </Editable>
      ) : (
        <Editable id="capture" name="Destination action" component="Button">
          <Button>Destination view</Button>
        </Editable>
      )}
    </StudioEditor>
  );
}

describe('Studio preserves work at draft boundaries', () => {
  it.each(['New from Current', 'Open target in Lab'] as const)(
    'retains offscreen source mappings, ancestors and the original scene when %s preserves a draft',
    async (action) => {
      const target = savedTarget();
      target.document = {
        ...target.document,
        composition: 'workshop',
        scene: { surface: 'workshop', scenario: 'default' },
      };
      storage.targets = [target];
      const mounted = render(<SourcePreservationFixture />);
      fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
      await screen.findByRole('treeitem', { name: /Destination action/ });
      fireEvent.change(screen.getByLabelText('Experiment name'), {
        target: { value: 'Authored A' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Show recorder scene' }));
      fireEvent.click(await screen.findByRole('treeitem', { name: /Recorder action/ }));
      fireEvent.change(screen.getByLabelText('Layer text'), {
        target: { value: 'Authored recorder action' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Show editor scene' }));
      fireEvent.click(await screen.findByRole('treeitem', { name: /Editor action/ }));
      fireEvent.change(screen.getByLabelText('Layer text'), {
        target: { value: 'Authored editor action' },
      });
      expect(document.querySelector('[data-editable-id="record.root"]')).toBeNull();
      fireEvent(window, new Event('pagehide'));
      await waitFor(() =>
        expect(storage.drafts.get('first-story')?.sources?.['record.primary'].source).toBe(
          'app/quick/ExoSnap/Quick/Button.qml',
        ),
      );

      if (action === 'New from Current') {
        fireEvent.click(screen.getByRole('button', { name: 'Current' }));
      } else {
        fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
        fireEvent.change(screen.getByLabelText('Open saved target'), {
          target: { value: target.id },
        });
        await screen.findByRole('button', { name: 'Target B content' });
      }
      expect(document.querySelector('[data-editable-id="record.root"]')).toBeNull();
      expect(document.querySelector('[data-editable-id="editor.root"]')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: action }));

      await waitFor(() =>
        expect(storage.experiments.find((item) => item.name === 'Authored A')).toBeDefined(),
      );
      const preserved = storage.experiments.find((item) => item.name === 'Authored A')!;
      expect(preserved.document).toMatchObject({
        composition: 'product',
        scene: { surface: 'edit', scenario: 'edit-media' },
        overrides: {
          'record.primary': { text: 'Authored recorder action' },
          'editor.primary': { text: 'Authored editor action' },
        },
        sources: {
          'record.primary': {
            source: 'app/quick/ExoSnap/Quick/Button.qml',
            parentId: 'record.transport',
            component: 'Button',
          },
          'record.transport': {
            source: 'app/quick/ExoSnap/Quick/RecordTransportDock.qml',
            parentId: 'record.root',
          },
          'record.root': { source: 'app/quick/ExoSnap/Quick/RecordPage.qml' },
          'editor.primary': {
            source: 'app/quick/ExoSnap/Quick/Button.qml',
            parentId: 'editor.root',
          },
          'editor.root': { source: 'app/quick/ExoSnap/Quick/EditPage.qml' },
        },
      });
      await waitFor(() =>
        expect(screen.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'lab'),
      );

      mounted.unmount();
      storage.drafts.clear();
      localStorage.clear();
      render(<SourcePreservationFixture />);
      fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
      await screen.findByRole('treeitem', { name: /Destination action/ });
      fireEvent.change(screen.getByLabelText('Open saved experiment'), {
        target: { value: preserved.id },
      });
      expect(
        await screen.findByRole('button', { name: 'Authored editor action' }),
      ).toBeInTheDocument();
      expect(document.querySelector('[data-editable-id="record.root"]')).toBeNull();
      fireEvent(window, new Event('pagehide'));
      await waitFor(() =>
        expect(storage.drafts.get('first-story')?.sources?.['record.primary']).toMatchObject({
          source: 'app/quick/ExoSnap/Quick/Button.qml',
          parentId: 'record.transport',
        }),
      );
    },
  );

  it.each(['New from Current', 'Open target in Lab'] as const)(
    'preserves the draft when %s follows another tab replacing a cached matching experiment',
    async (action) => {
      const previous: DesignDocument = {
        ...createDocument('first-story'),
        composition: 'custom',
        name: 'Authored A',
        overrides: { capture: { text: 'Keep work in the current tab' } },
      };
      storage.experiments = [saved(previous)];
      storage.drafts.set('first-story', previous);
      const target = savedTarget();
      storage.targets = [target];
      render(<Fixture />);
      await screen.findByRole('button', { name: 'Reopen Lab draft' });
      const otherTab = saved({
        ...previous,
        overrides: { capture: { text: 'Keep work from the other tab' } },
      });
      storage.experiments = [otherTab];

      if (action === 'Open target in Lab') {
        fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
        fireEvent.change(screen.getByLabelText('Open saved target'), {
          target: { value: target.id },
        });
      }
      fireEvent.click(screen.getByRole('button', { name: action }));

      await waitFor(() => expect(storage.experiments).toHaveLength(2));
      expect(storage.experiments[0]).toEqual(otherTab);
      expect(storage.experiments[1].document).toMatchObject({
        name: 'Authored A copy',
        overrides: previous.overrides,
      });
      await waitFor(() =>
        expect(screen.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'lab'),
      );
    },
  );

  it('retains a fresh Lab edit and its recovery across Current when primary writes fail', async () => {
    storage.failDrafts = true;
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Capture button/ }));
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'Fresh work without a committed draft' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Current' }));
    await act(async () => {});
    expect(storage.drafts.has('first-story')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Lab' }));

    expect(
      screen.getByRole('button', { name: 'Fresh work without a committed draft' }),
    ).toBeInTheDocument();
    expect(readDraftRecovery('first-story')?.overrides.capture?.text).toBe(
      'Fresh work without a committed draft',
    );
  });

  it('retains a fresh Lab edit when returning before its first primary save completes', async () => {
    let releaseSave = () => {};
    storage.holdDraftSave = new Promise<void>((resolve) => {
      releaseSave = resolve;
    });
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Capture button/ }));
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'Fresh work while saving' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Current' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lab' }));

    try {
      expect(screen.getByRole('button', { name: 'Fresh work while saving' })).toBeInTheDocument();
      expect(readDraftRecovery('first-story')?.overrides.capture?.text).toBe(
        'Fresh work while saving',
      );
    } finally {
      await act(async () => {
        releaseSave();
        await storage.holdDraftSave;
      });
    }
    await waitFor(() =>
      expect(storage.drafts.get('first-story')?.overrides.capture?.text).toBe(
        'Fresh work while saving',
      ),
    );
    expect(screen.getByRole('button', { name: 'Fresh work while saving' })).toBeInTheDocument();
  });

  it('returns from a viewed Target to the existing unnamed Lab document and its undo history', async () => {
    const target = savedTarget();
    storage.targets = [target];
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Capture button/ }));
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'Original Lab A edit' },
    });
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'Later Lab A edit' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
    fireEvent.change(screen.getByLabelText('Open saved target'), {
      target: { value: target.id },
    });
    await screen.findByRole('button', { name: 'Target B content' });

    fireEvent.click(screen.getByRole('button', { name: 'Lab' }));

    expect(screen.getByRole('button', { name: 'Later Lab A edit' })).toBeInTheDocument();
    expect(screen.getByLabelText('Experiment name')).toHaveValue('Untitled experiment');
    fireEvent.click(screen.getByRole('button', { name: '↶ Undo' }));
    expect(screen.getByRole('button', { name: 'Original Lab A edit' })).toBeInTheDocument();
    expect(storage.targets).toEqual([target]);
  });

  it.each(['unsaved', 'changed named'] as const)(
    'preserves the prior %s Lab document before explicitly opening a Target in Lab',
    async (priorKind) => {
      const target = savedTarget();
      storage.targets = [target];
      const earlierNamed: DesignDocument = {
        ...createDocument('first-story'),
        composition: 'custom',
        name: 'Experiment A',
        overrides: { capture: { text: 'Earlier named A' } },
      };
      if (priorKind === 'changed named') {
        storage.experiments = [saved(earlierNamed)];
        storage.drafts.set('first-story', structuredClone(earlierNamed));
      }
      render(<Fixture />);
      fireEvent.click(
        await screen.findByRole('button', {
          name: priorKind === 'changed named' ? 'Reopen Lab draft' : 'Open in Lab',
        }),
      );
      fireEvent.click(await screen.findByRole('treeitem', { name: /Capture button/ }));
      fireEvent.change(screen.getByLabelText('Layer text'), {
        target: { value: 'Work in Lab A to preserve' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
      fireEvent.change(screen.getByLabelText('Open saved target'), {
        target: { value: target.id },
      });
      await screen.findByRole('button', { name: 'Target B content' });

      fireEvent.click(screen.getByRole('button', { name: 'Open target in Lab' }));

      await waitFor(() =>
        expect(
          storage.experiments.find(
            (item) => item.document.overrides.capture?.text === 'Work in Lab A to preserve',
          ),
        ).toBeDefined(),
      );
      const preserved = storage.experiments.find(
        (item) => item.document.overrides.capture?.text === 'Work in Lab A to preserve',
      )!;
      expect(preserved.name).toBe(
        priorKind === 'changed named' ? 'Experiment A copy' : 'Untitled experiment',
      );
      if (priorKind === 'changed named')
        expect(storage.experiments.find((item) => item.name === 'Experiment A')?.document).toEqual(
          earlierNamed,
        );
      await waitFor(() =>
        expect(screen.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'lab'),
      );
      expect(screen.getByRole('button', { name: 'Target B content' })).toBeInTheDocument();
      expect(screen.getByLabelText('Experiment name')).toHaveValue('Target B');
      expect(storage.targets).toEqual([target]);
    },
  );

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
