import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Workbench } from '../src/workflows/Workbench';
import { Editable } from '../src/inspector/Editable';
import { Button } from '../src/components';
import { BASELINE, LEGACY_BASELINE, createDocument } from '../src/inspector/format';
import type { DesignDocument } from '../src/inspector/types';
import * as persistence from '../src/inspector/persistence';
import { AppShell } from '../src/windows/AppShell';
import { CompositionWorkshop } from '../src/experiments/CompositionWorkshop';
import { ThemeProvider } from '../src/tokens/theme';

const storage = vi.hoisted(() => ({
  draft: undefined as DesignDocument | undefined,
  experiments: [] as unknown[],
  targets: [] as { id: string; savedAt: string; document: DesignDocument }[],
}));
vi.mock('idb-keyval', async (importOriginal) => ({
  ...(await importOriginal<typeof import('idb-keyval')>()),
  update: vi.fn(async (key: string, transform: (value: unknown) => unknown[]) => {
    if (key !== 'exosnap-design:v1:experiments')
      throw new Error('Unexpected collection in the workspace persistence fixture.');
    storage.experiments = structuredClone(transform(structuredClone(storage.experiments)));
  }),
}));
vi.mock('../src/inspector/persistence', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/inspector/persistence')>()),
  loadDraft: vi.fn(async () => storage.draft),
  saveDraft: vi.fn(async (document: DesignDocument) => {
    storage.draft = structuredClone(document);
  }),
  discardDraft: vi.fn(async () => {
    storage.draft = undefined;
  }),
  listExperiments: vi.fn(async () => []),
  saveExperiment: vi.fn(async () => []),
}));
vi.mock('../src/targets/persistence', () => ({
  listTargets: vi.fn(async () => storage.targets),
  saveTarget: vi.fn(async (document: DesignDocument) => {
    storage.targets = [
      {
        id: `${document.storyId}:${document.name}`,
        savedAt: '2026-11-29',
        document: structuredClone(document),
      },
    ];
    return storage.targets;
  }),
  deleteTarget: vi.fn(async () => {
    storage.targets = [];
    return [];
  }),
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
  storage.experiments = [];
  storage.targets = [];
  vi.mocked(persistence.loadDraft)
    .mockReset()
    .mockImplementation(async () => storage.draft);
  vi.mocked(persistence.saveDraft).mockClear();
});

function Fixture({ action = vi.fn() }: { action?: () => void }) {
  return (
    <Workbench>
      <Editable id="frame" name="Frame" container layout="flex">
        <Editable
          id="capture"
          name="Capture button"
          component="Button"
          source="app/quick/ExoSnap/Quick/Button.qml"
        >
          <Button onClick={action}>Capture</Button>
        </Editable>
      </Editable>
    </Workbench>
  );
}

describe('Current, Lab and Targets', () => {
  it('flushes the last completed edit when leaving Lab before autosave runs', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save experiment' })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole('treeitem', { name: /Capture button/ }));
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'Preserved immediately' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Current' }));
    await waitFor(() =>
      expect(storage.draft?.overrides.capture?.text).toBe('Preserved immediately'),
    );
    expect(screen.getByRole('button', { name: 'Capture' })).toBeEnabled();
  });

  it('keeps an unreadable saved draft protected while the user exports a recoverable new edit', async () => {
    vi.mocked(persistence.loadDraft).mockRejectedValue(new Error('Unsupported document version'));
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save experiment' })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole('treeitem', { name: /Capture button/ }));
    fireEvent.change(screen.getByLabelText('Layer text'), {
      target: { value: 'Recoverable work' },
    });
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(persistence.saveDraft).not.toHaveBeenCalled();
    expect(screen.getByText(/Saved draft is protected/)).toBeInTheDocument();
  });

  it('navigates the layer tree by keyboard without changing document spacing', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    const frame = await screen.findByRole('treeitem', { name: /Frame/ });
    fireEvent.click(frame);
    fireEvent.keyDown(frame, { key: 'ArrowDown' });
    expect(screen.getByRole('treeitem', { name: /Capture button/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(document.querySelector('[data-editable-id="frame"]')).not.toHaveStyle({
      marginTop: '1px',
    });
  });

  it('collapses either editing panel and preserves selection across Preview and Edit', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Capture button/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Hide layers' }));
    expect(screen.queryByRole('complementary', { name: 'Layers' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    expect(screen.getByLabelText('Layer text')).toHaveValue('Capture');
    fireEvent.click(screen.getByRole('button', { name: 'Hide inspector' }));
    expect(
      screen.queryByRole('complementary', { name: 'Design inspector' }),
    ).not.toBeInTheDocument();
  });

  it('keeps explicit Storybook scene controls connected after Lab returns to Current', () => {
    const fixture = (scenario: string) => (
      <Workbench initialScene={{ surface: 'record', scenario }} globals={{ locale: 'en' }}>
        <AppShell scenario={scenario} />
      </Workbench>
    );
    const mounted = render(fixture('ready'));
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.click(screen.getByRole('button', { name: 'Current' }));
    mounted.rerender(fixture('paused'));
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();
    mounted.rerender(fixture('ready'));
    expect(
      document.querySelector('[data-editable-id="recorder.record-button"] button'),
    ).toHaveTextContent('Record');
  });

  it('seeds active recording Settings from the same fresh state as an AppShell scene reset', () => {
    const mounted = render(
      <ThemeProvider locale="en">
        <AppShell surface="settings" scenario="settings-standard" />
      </ThemeProvider>,
    );
    fireEvent.change(screen.getByRole('combobox', { name: 'Container' }), {
      target: { value: 'MP4' },
    });
    expect(screen.getByRole('combobox', { name: 'Container' })).toHaveValue('MP4');
    mounted.rerender(
      <ThemeProvider locale="en">
        <AppShell surface="record" scenario="recording" />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('combobox', { name: 'Container' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Container' })).toHaveValue('MKV');
  });

  it.each([false, true])(
    'restores a Countdown target against its destination minimum with navigation=%s',
    async (navigation) => {
      const target = createDocument('windows-application--live', {
        locale: 'en',
        width: 860,
        height: 500,
      });
      target.name = 'Countdown target';
      target.scene = { surface: 'countdown', scenario: 'countdown' };
      storage.targets = [{ id: 'countdown-target', savedAt: '2026-11-29', document: target }];
      render(
        <Workbench navigation={navigation} globals={{ locale: 'en' }}>
          <AppShell />
        </Workbench>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
      await screen.findByRole('option', { name: /Countdown target/ });
      fireEvent.change(screen.getByLabelText('Open saved target'), {
        target: { value: 'countdown-target' },
      });
      await waitFor(() =>
        expect(screen.getByTestId('desktop-viewport')).toHaveStyle({
          width: '860px',
          height: '500px',
        }),
      );
      expect(screen.getByLabelText('Window height')).toHaveAttribute('min', '120');
      expect(document.querySelector('[data-editable-id="countdown.root"]')).toBeInTheDocument();
    },
  );

  it('resets actual Recorder source changes at workspace boundaries and same-scene Target restores', async () => {
    const target = createDocument('windows-application--live', { locale: 'en' });
    target.name = 'Ready target';
    target.scene = { surface: 'record', scenario: 'ready' };
    storage.targets = [
      { id: 'ready-target', savedAt: '2026-11-29', document: target },
      {
        id: 'second-ready-target',
        savedAt: '2026-11-29',
        document: { ...target, name: 'Another ready fixture' },
      },
    ];
    render(
      <Workbench globals={{ locale: 'en' }}>
        <AppShell />
      </Workbench>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Authoring toolbar' })).getByRole('button', {
        name: 'Preview',
      }),
    );
    const changeSource = () => {
      fireEvent.click(screen.getByRole('button', { name: 'Display: Display 1' }));
      fireEvent.click(screen.getByRole('radio', { name: 'Windows' }));
      fireEvent.click(screen.getByRole('button', { name: 'Task Manager Windows' }));
      fireEvent.click(screen.getByRole('button', { name: 'Use source' }));
    };
    changeSource();
    expect(screen.getByRole('button', { name: 'Window: Task Manager' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Current' }));
    expect(await screen.findByRole('button', { name: 'Display: Display 1' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
    await screen.findByRole('option', { name: /Ready target/ });
    fireEvent.change(screen.getByLabelText('Open saved target'), {
      target: { value: 'ready-target' },
    });
    changeSource();
    fireEvent.change(screen.getByLabelText('Open saved target'), {
      target: { value: 'second-ready-target' },
    });
    expect(await screen.findByRole('button', { name: 'Display: Display 1' })).toBeInTheDocument();
  });

  it('seeds a workspace reset from the live paused scene rather than original ready story args', async () => {
    render(
      <Workbench globals={{ locale: 'en' }}>
        <AppShell scenario="ready" />
      </Workbench>,
    );
    fireEvent.click(document.querySelector('[data-editable-id="recorder.record-button"] button')!);
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Authoring toolbar' })).getByRole('button', {
        name: 'Preview',
      }),
    );
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Authoring toolbar' })).getByRole('button', {
        name: 'Edit design',
      }),
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save as Target' })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save as Target' }));
    await waitFor(() =>
      expect(storage.targets[0]?.document.scene).toEqual({ surface: 'record', scenario: 'paused' }),
    );
  });

  it.each([false, true])(
    'saves Workshop identity and restores its composition when imported into Application (legacy identity=%s)',
    async (legacy) => {
      const mounted = render(
        <Workbench
          storyId="design-lab-compositions--workshop"
          globals={{ locale: 'en', edit: true }}
        >
          <CompositionWorkshop />
        </Workbench>,
      );
      fireEvent.click(await screen.findByRole('treeitem', { name: /Editable heading/ }));
      fireEvent.change(screen.getByLabelText('Layer text'), {
        target: { value: 'Portable Workshop heading' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Save as Target' }));
      await waitFor(() => expect(storage.targets).toHaveLength(1));
      expect(storage.targets[0].document).toMatchObject({
        composition: 'workshop',
        scene: { surface: 'workshop', scenario: 'default' },
      });
      const saved = structuredClone(storage.targets[0].document);
      if (legacy) {
        delete saved.composition;
        saved.scene = { surface: 'record', scenario: 'ready' };
        storage.targets[0].document = saved;
      }
      mounted.unmount();
      storage.draft = undefined;
      render(
        <Workbench navigation globals={{ locale: 'en' }}>
          <AppShell />
        </Workbench>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
      fireEvent.click(screen.getByRole('button', { name: 'Import' }));
      fireEvent.change(screen.getByLabelText('Experiment JSON'), {
        target: { value: JSON.stringify(saved) },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Apply import' }));
      expect(await screen.findByText('Portable Workshop heading')).toBeInTheDocument();
      expect(document.querySelector('[data-editable-id="recorder.root"]')).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Current' }));
      expect(document.querySelector('[data-editable-id="recorder.root"]')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
      await screen.findByRole('option', { name: /Untitled experiment/ });
      fireEvent.change(screen.getByLabelText('Open saved target'), {
        target: { value: storage.targets[0].id },
      });
      expect(await screen.findByText('Portable Workshop heading')).toBeInTheDocument();
    },
  );

  it('keeps an imported document when the author imports from an open Target', async () => {
    const target = createDocument('windows-application--live');
    target.name = 'Existing target';
    target.overrides.capture = { text: 'Saved target label' };
    storage.targets = [
      { id: `${target.storyId}:${target.name}`, savedAt: '2026-11-29', document: target },
    ];
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
    await waitFor(() =>
      expect(screen.getByRole('option', { name: /Existing target/ })).toBeInTheDocument(),
    );
    fireEvent.change(screen.getByLabelText('Open saved target'), {
      target: { value: storage.targets[0].id },
    });
    expect(screen.getByRole('button', { name: 'Saved target label' })).toBeInTheDocument();
    const imported = {
      ...target,
      name: 'Imported document',
      overrides: { capture: { text: 'Imported label' } },
    };
    fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
    fireEvent.click(screen.getByRole('button', { name: 'Import' }));
    fireEvent.change(screen.getByLabelText('Experiment JSON'), {
      target: { value: JSON.stringify(imported) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply import' }));
    expect(await screen.findByRole('button', { name: 'Imported label' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Saved target label' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Current' }));
    expect(screen.getByRole('button', { name: 'Capture' })).toBeEnabled();
    expect(storage.targets[0].document.overrides.capture.text).toBe('Saved target label');
  });

  it('reports a blank-name export error without an unhandled event error or download', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.change(await screen.findByLabelText('Experiment name'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
    fireEvent.click(screen.getByRole('button', { name: 'Export JSON' }));
    expect(screen.getByRole('status', { name: 'Studio status' })).toHaveTextContent(
      'JSON export failed: Experiment name must contain 1–100 characters.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate draft' }));
    expect(screen.getByRole('status', { name: 'Studio status' })).toHaveTextContent(
      'Duplicate failed: Experiment name must contain 1–100 characters.',
    );
  });
  it('requires explicit migration before old-baseline overrides are rendered or saved on new components', async () => {
    storage.draft = {
      ...createDocument('windows-application--live'),
      baseline: LEGACY_BASELINE,
      overrides: { capture: { text: 'Legacy label' } },
    };
    render(<Fixture />);
    await screen.findByRole('button', { name: 'Reopen Lab draft' });
    expect(screen.getByRole('button', { name: 'Capture' })).toBeEnabled();
    expect(screen.queryByRole('status', { name: 'Baseline migration' })).not.toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Studio status' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reopen Lab draft' }));
    expect(screen.getByRole('button', { name: 'Capture' })).toBeEnabled();
    const migration = screen.getByRole('status', { name: 'Baseline migration' });
    expect(screen.queryByRole('status', { name: 'Studio status' })).not.toBeInTheDocument();
    fireEvent.click(within(migration).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
    expect(screen.queryByRole('status', { name: 'Baseline migration' })).not.toBeInTheDocument();
    expect(storage.draft?.baseline).toBe(LEGACY_BASELINE);
    fireEvent.click(screen.getByRole('button', { name: 'Reopen Lab draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update & open' }));
    expect(await screen.findByRole('button', { name: 'Legacy label' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save as Target' }));
    await waitFor(() => expect(storage.targets).toHaveLength(1));
    expect(storage.targets[0].document).toMatchObject({
      baseline: BASELINE,
      originBaseline: LEGACY_BASELINE,
    });
  });

  it('starts a new draft without showing an unrelated legacy migration prompt', async () => {
    storage.draft = {
      ...createDocument('windows-application--live'),
      baseline: LEGACY_BASELINE,
      overrides: { capture: { text: 'Legacy label' } },
    };
    render(<Fixture />);
    await screen.findByRole('button', { name: 'Reopen Lab draft' });
    fireEvent.click(screen.getByRole('button', { name: 'New from Current' }));
    await waitFor(() =>
      expect(screen.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'lab'),
    );
    expect(screen.queryByRole('status', { name: 'Baseline migration' })).not.toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Studio status' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Capture' })).toBeEnabled();
  });

  it('keeps a hydrated Lab draft and its theme out of interactive Current, then reopens and restores Current', async () => {
    const draft = createDocument('windows-application--live', { theme: 'light', locale: 'en' });
    draft.overrides.capture = {
      component: 'Button',
      text: 'Draft only',
      props: { disabled: true },
    };
    draft.tokens = { background: '#123456' };
    storage.draft = draft;
    const action = vi.fn();
    render(<Fixture action={action} />);
    await screen.findByRole('button', { name: 'Reopen Lab draft' });
    expect(screen.getByRole('button', { name: 'Capture' })).toBeEnabled();
    expect(screen.getByLabelText('Studio theme')).toHaveValue('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Capture' }));
    expect(action).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Reopen Lab draft' }));
    expect(await screen.findByRole('button', { name: 'Draft only' })).toBeDisabled();
    await waitFor(() => expect(screen.getByLabelText('Studio theme')).toHaveValue('light'));
    fireEvent.click(screen.getByRole('button', { name: 'Current' }));
    expect(screen.getByRole('button', { name: 'Capture' })).toBeEnabled();
    expect(screen.getByLabelText('Studio theme')).toHaveValue('dark');
    expect(document.querySelector('.studio-canvas')).not.toHaveStyle({
      '--exo-background': '#123456',
    });
    fireEvent.click(screen.getByRole('button', { name: 'New from Current' }));
    await waitFor(() =>
      expect(screen.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'lab'),
    );
    expect(screen.getByRole('button', { name: 'Capture' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: '↶ Undo' }));
    expect(await screen.findByRole('button', { name: 'Draft only' })).toBeDisabled();
    await waitFor(() => expect(screen.getByLabelText('Studio theme')).toHaveValue('light'));
  });

  it('saves an independent Target, reopens its original document and discards only the temporary Lab draft', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Open in Lab' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Capture button/ }));
    fireEvent.change(screen.getByLabelText('Layer text'), { target: { value: 'Target capture' } });
    fireEvent.change(screen.getByLabelText('Experiment name'), {
      target: { value: 'Capture target' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save as Target' }));
    await waitFor(() => expect(storage.targets).toHaveLength(1));
    expect(storage.targets[0].document.sources?.capture.source).toContain('Button.qml');
    expect(storage.targets[0].document.scene).toEqual({ surface: 'record', scenario: 'ready' });
    fireEvent.change(screen.getByLabelText('Layer text'), { target: { value: 'Later draft' } });
    expect(storage.targets[0].document.overrides.capture.text).toBe('Target capture');
    fireEvent.click(screen.getByRole('button', { name: 'Targets' }));
    expect(await screen.findByRole('button', { name: 'Target capture' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open target in Lab' }));
    expect(await screen.findByLabelText('Experiment name')).toHaveValue('Capture target');
    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Current' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
    expect(storage.draft).toBeUndefined();
    expect(storage.targets).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Capture' })).toBeEnabled();
  });
});
