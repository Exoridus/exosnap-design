import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Recorder } from '../src/windows/Recorder';
import { ThemeProvider } from '../src/tokens/theme';
import { RecordSourcePicker } from '../src/components/RecordSourcePicker';
import { createSourcePickerPreferences, type CaptureSource } from '../src/mocks/sourcePicker';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe('native source-picker transaction', () => {
  it('dismisses from a shell-wide backdrop without committing a source', async () => {
    const user = userEvent.setup();
    const shellAction = vi.fn();
    const view = render(
      <ThemeProvider locale="en">
        <div className="app-shell">
          <button onClick={shellAction}>Settings</button>
          <Recorder scenario="source-picker-windows-many-windows" />
        </div>
      </ThemeProvider>,
    );
    const backdrop = view.container.querySelector<HTMLElement>(
      '.app-shell > .source-picker-shell-backdrop',
    );
    expect(backdrop).not.toBeNull();
    await user.click(backdrop!);
    expect(screen.queryByRole('dialog', { name: 'Choose capture source' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Display: Display 1' })).toBeVisible();
    expect(shellAction).not.toHaveBeenCalled();
  });

  it('searches a long window list without committing a pending choice on Cancel', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <Recorder scenario="source-picker-windows-many-windows" />
      </ThemeProvider>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Choose capture source' });
    await user.type(within(dialog).getByRole('searchbox', { name: 'Search windows' }), 'Notepad');
    await user.click(within(dialog).getByRole('button', { name: 'Untitled Notepad' }));
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Display: Display 1' })).toBeVisible();
  });

  it('commits a stable window identity and reopens with its current selection', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <Recorder scenario="source-picker-windows-many-windows" />
      </ThemeProvider>,
    );
    await user.type(screen.getByRole('searchbox', { name: 'Search windows' }), 'Notepad');
    await user.click(screen.getByRole('button', { name: 'Untitled Notepad' }));
    await user.click(screen.getByRole('button', { name: 'Use source' }));
    await user.click(screen.getByRole('button', { name: 'Window: Untitled' }));
    expect(screen.getByRole('button', { name: 'Untitled Notepad' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('refuses to commit an unavailable identity even when a replacement has the same title', async () => {
    const user = userEvent.setup();
    const commit = vi.fn();
    const source: CaptureSource = {
      id: 'window-lifetime-1',
      title: 'Untitled',
      application: 'Notepad',
      kind: 'window',
      available: true,
    };
    const props = {
      open: true,
      scenario: 'source-picker-windows',
      selectedId: source.id,
      selectedKind: 'window' as const,
      preferences: createSourcePickerPreferences(),
      onPreferencesChange: vi.fn(),
      onCommit: commit,
      onRegionPreset: vi.fn(),
      onClose: vi.fn(),
    };
    const view = render(
      <ThemeProvider locale="en">
        <RecordSourcePicker {...props} sources={[source]} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('button', { name: 'Use source' })).toBeEnabled();
    view.rerender(
      <ThemeProvider locale="en">
        <RecordSourcePicker {...props} sources={[{ ...source, id: 'window-lifetime-2' }]} />
      </ThemeProvider>,
    );
    expect(screen.getByText('Selected source is no longer available.')).toBeVisible();
    const useSource = screen.getByRole('button', { name: 'Use source' });
    expect(useSource).toBeDisabled();
    await user.click(useSource);
    expect(commit).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Untitled Notepad' }));
    await user.click(useSource);
    expect(commit).toHaveBeenCalledWith(expect.objectContaining({ id: 'window-lifetime-2' }));
  });

  it('keeps application hide rules across picker sessions and can reveal the hidden source', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <Recorder scenario="source-picker-windows-many-windows" />
      </ThemeProvider>,
    );
    await user.type(screen.getByRole('searchbox', { name: 'Search windows' }), 'Notepad');
    await user.click(screen.getByRole('button', { name: 'Window hide options: Untitled' }));
    await user.click(screen.getByRole('menuitem', { name: 'Hide this application…' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Hide all windows from Notepad?' })).getByRole(
        'button',
        { name: 'Hide' },
      ),
    );
    expect(
      screen.getByText('No visible windows. Show hidden windows to review them.'),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Display: Display 1' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search windows' }), 'Notepad');
    await user.click(screen.getByRole('button', { name: 'Window filters' }));
    await user.click(screen.getByRole('checkbox', { name: 'Show hidden (1)' }));
    expect(screen.getByRole('button', { name: 'Untitled Notepad' })).toBeVisible();
  });

  it('keeps a region preset pending before opening an editable rectangle in physical pixels', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <Recorder scenario="source-picker-region" />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole('button', { name: '1:1' }));
    expect(screen.getByRole('dialog')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Use source' }));
    expect(screen.getByText('756 × 756 px')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Use selected region' }));
    expect(screen.getByRole('button', { name: 'Region: Display 1 (756 × 756)' })).toBeVisible();
  });
});
