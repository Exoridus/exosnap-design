import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DesignContext } from '../src/inspector/context';
import { createDocument } from '../src/inspector/format';
import { ThemeProvider } from '../src/tokens/theme';
import { Editor } from '../src/windows/Editor';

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
afterEach(() => vi.useRealTimers());

function editorView(scenario: string, development = true) {
  const document = {
    ...createDocument('editor-development', { locale: 'en' }),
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
        <Editor scenario={scenario} />
      </DesignContext.Provider>
    </ThemeProvider>
  );
}

function mount(scenario: string, development = true) {
  return render(editorView(scenario, development));
}

describe('v0.12 target editor surfaces', () => {
  it('requires explicit development metadata for the project transaction UI', () => {
    const current = mount('v012-project-recovery', false);
    expect(
      screen.queryByRole('dialog', { name: 'Recover an editor project' }),
    ).not.toBeInTheDocument();
    current.unmount();
    mount('v012-project-recovery');
    expect(screen.getByRole('dialog', { name: 'Recover an editor project' })).toBeVisible();
  });

  it('resets an uncontrolled editor when the same scenario changes development identity', () => {
    vi.useFakeTimers();
    const view = mount('edit-default');
    fireEvent.click(screen.getByRole('button', { name: 'Project' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Save projectCtrl/ }));
    expect(screen.getByRole('button', { name: 'Project operation in progress' })).toBeDisabled();
    view.rerender(editorView('edit-default', false));
    fireEvent.click(screen.getByRole('button', { name: 'Project' }));
    expect(screen.getByRole('menuitem', { name: /New project/ })).toBeVisible();
    fireEvent.click(screen.getByRole('menuitem', { name: /Save projectCtrl/ }));
    expect(screen.queryByRole('button', { name: 'Project operation in progress' })).toBeNull();
    view.rerender(editorView('edit-default', true));
    fireEvent.click(screen.getByRole('button', { name: 'Project' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Save projectCtrl/ }));
    expect(screen.getByRole('button', { name: 'Project operation in progress' })).toBeDisabled();
  });

  it('opens recovery as a copy and retains its offer after cancelling Save As', () => {
    vi.useFakeTimers();
    mount('v012-project-recovery');
    const recovery = screen.getByRole('dialog', { name: 'Recover an editor project' });
    expect(screen.getByRole('status', { name: 'Project status' })).toHaveTextContent(
      'Not saved yet',
    );
    expect(within(recovery).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    fireEvent.click(within(recovery).getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('status', { name: 'Project status' })).toHaveTextContent(
      'Opening project',
    );
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole('status', { name: 'Project status' })).toHaveTextContent(
      'Recovered copy',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Project (unsaved changes)' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Save projectCtrl/ }));
    const save = screen.getByRole('dialog', { name: 'Save project as' });
    fireEvent.click(within(save).getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Project (unsaved changes)' }));
    expect(screen.getByRole('menuitem', { name: 'Recover project…' })).toBeVisible();
    fireEvent.click(screen.getByRole('menuitem', { name: /Save project as/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Project file' }), {
      target: { value: 'Recovered cut.exoproj' },
    });
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Save project as' })).getByRole('button', {
        name: 'Save',
      }),
    );
    expect(screen.getByRole('status', { name: 'Project status' })).toHaveTextContent(
      'Saving project',
    );
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole('status', { name: 'Project status' })).toHaveTextContent('Saved');
    fireEvent.click(screen.getByRole('button', { name: 'Project' }));
    expect(screen.queryByRole('menuitem', { name: 'Recover project…' })).not.toBeInTheDocument();
  });

  it('offers Save As for a conflict and completes saving the new name', () => {
    vi.useFakeTimers();
    mount('v012-project-conflict');
    const failure = screen.getByRole('dialog', { name: 'Editor project' });
    expect(within(failure).getByText(/changed outside the editor/)).toBeVisible();
    fireEvent.click(within(failure).getByRole('button', { name: 'Save project as…' }));
    expect(screen.getByRole('textbox', { name: 'Project file' })).toHaveValue(
      'Ridge Run copy.exoproj',
    );
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Save project as' })).getByRole('button', {
        name: 'Save',
      }),
    );
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole('status', { name: 'Project status' })).toHaveTextContent(
      'Ridge Run copy.exoproj',
    );
    expect(screen.getByRole('status', { name: 'Project status' })).toHaveTextContent('Saved');
  });

  it('starts a new project with an untitled Save As filename instead of the previous file', () => {
    mount('v012-project-ready');
    fireEvent.click(screen.getByRole('button', { name: 'Project' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /New project/ }));
    expect(screen.getByRole('status', { name: 'Project status' })).toHaveTextContent(
      'Not saved yet',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Project' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Save projectCtrl/ }));
    expect(screen.getByRole('textbox', { name: 'Project file' })).toHaveValue('Untitled project');
  });

  it('reorders from the keyboard and confirms track deletion without deleting media', () => {
    mount('v012-multitrack');
    const grip = screen.getByRole('button', { name: 'Reorder A2 Mic. Use Up and Down.' });
    fireEvent.keyDown(grip, { key: 'ArrowUp' });
    expect(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'A2 Mic track actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete track' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete track A2 Mic?' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(within(dialog).getByText(/Source files are kept/)).toBeVisible();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete track' }));
    expect(
      screen.queryByRole('button', { name: 'Reorder A2 Mic. Use Up and Down.' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' }));
    expect(screen.getByRole('button', { name: 'Reorder A2 Mic. Use Up and Down.' })).toBeVisible();
  });

  it('updates the visible video stack when upper tracks are reordered or hidden', () => {
    const view = mount('v012-multitrack');
    const layers = () =>
      [...view.container.querySelectorAll('[data-editor-preview-layer]')].map((node) =>
        node.getAttribute('data-editor-preview-layer'),
      );
    expect(layers()).toEqual(['video-2', 'video-overlay']);
    fireEvent.keyDown(
      screen.getByRole('button', { name: 'Reorder V2 Overlay. Use Up and Down.' }),
      { key: 'ArrowDown' },
    );
    expect(layers()).toEqual(['video-overlay', 'video-2']);
    fireEvent.click(screen.getByRole('button', { name: 'V2 Overlay track actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Toggle visibility' }));
    expect(layers()).toEqual(['video-2']);
  });

  it('keeps the relink refusal visible with the Apply action outside the scrolling review', () => {
    mount('v012-project-missing');
    fireEvent.click(screen.getByRole('button', { name: 'Practice.mkv actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Relink source' }));
    const dialog = screen.getByRole('dialog', { name: 'Relink source: Practice.mkv' });
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Replacement sample' }), {
      target: { value: 'short' },
    });
    const apply = within(dialog).getByRole('button', { name: 'Apply' });
    expect(apply).toBeDisabled();
    expect(within(apply.closest('footer')!).getByRole('status')).toHaveTextContent(
      'Replacement is too short',
    );
  });
});
