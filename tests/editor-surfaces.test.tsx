import { useReducer } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Editor } from '../src/windows/Editor';
import { ThemeProvider } from '../src/tokens/theme';
import { createEditorState, editorReducer } from '../src/mocks/editor';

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

function mount(scenario: string) {
  function Session() {
    const [state, dispatch] = useReducer(editorReducer, scenario, createEditorState);
    return (
      <ThemeProvider locale="en">
        <Editor state={state} dispatch={dispatch} manageClock={false} />
      </ThemeProvider>
    );
  }
  return render(<Session />);
}

describe('native Editor surfaces', () => {
  it('switches media tabs and explicitly places an imported fixture', async () => {
    const user = userEvent.setup();
    mount('edit-media-empty');
    await user.click(screen.getByRole('tab', { name: 'Folders' }));
    expect(screen.getByText('No folders added.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Add sample folder' }));
    expect(screen.getByRole('button', { name: /Sample recordings/ })).toBeVisible();
    await user.click(screen.getByRole('tab', { name: 'Project' }));
    await user.click(screen.getByRole('button', { name: 'Add media' }));
    await user.click(screen.getByRole('menuitem', { name: 'Add files' }));
    await user.click(screen.getByRole('button', { name: 'Import fixture' }));
    expect(screen.getByRole('button', { name: 'Place imported media' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Place imported media' }));
    expect(screen.getAllByRole('button', { name: /Intro card.mp4, [VA]/ })).toHaveLength(2);
  });

  it('keeps the source stream control focused and requires overlap consent before Apply', async () => {
    const user = userEvent.setup();
    mount('edit-source-audio-choice');
    const dialog = screen.getByRole('dialog', { name: 'Audio: Commentary.mkv' });
    const streams = within(dialog).getAllByRole('checkbox');
    await user.click(streams[0]);
    expect(streams[0]).toHaveFocus();
    await user.click(streams[1]);
    expect(within(dialog).getByRole('button', { name: 'Apply' })).toBeDisabled();
    await user.click(within(dialog).getByRole('checkbox', { name: /despite overlapping content/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Apply' }));
    expect(screen.queryByRole('dialog', { name: 'Audio: Commentary.mkv' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' })).toBeEnabled();
  });

  it('opens the native project discard guard with Cancel focused and saves before continuing', async () => {
    const user = userEvent.setup();
    mount('edit-project-discard');
    const dialog = screen.getByRole('dialog', { name: 'Save changes before continuing?' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Your next edit starts here')).toBeVisible();
  });

  it('commits track gain on slider release as one undoable edit and leaves solo outside history', async () => {
    const user = userEvent.setup();
    mount('edit-mix');
    const slider = screen.getByRole('slider', { name: 'A1 Game gain' });
    fireEvent.pointerDown(slider);
    fireEvent.change(slider, { target: { value: '-9' } });
    fireEvent.pointerUp(slider);
    expect(screen.getByRole('spinbutton', { name: 'A1 Game gain in decibels' })).toHaveDisplayValue(
      '-9',
    );
    await user.click(screen.getByRole('button', { name: 'Solo A1 Game (monitoring only)' }));
    await user.click(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' }));
    expect(screen.getByRole('spinbutton', { name: 'A1 Game gain in decibels' })).toHaveDisplayValue(
      '0',
    );
    expect(screen.getByRole('button', { name: 'Solo A1 Game (monitoring only)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('exposes editable video keys and gain-envelope points as distinct native controls', async () => {
    const user = userEvent.setup();
    const view = mount('edit-video-automation');
    expect(screen.getByRole('button', { name: 'Auto-Key (K)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Add keyframe for Scale' }));
    expect(screen.getByRole('button', { name: 'Remove keyframe for Scale' })).toBeVisible();
    view.unmount();
    mount('edit-audio-envelope');
    expect(screen.getByRole('combobox', { name: 'Gain envelope point' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Add gain point at playhead' }));
    expect(screen.getByRole('spinbutton', { name: 'Point gain (dB)' })).toBeVisible();
  });

  it('retries a failed export and preserves the existing cancel flow', async () => {
    const user = userEvent.setup();
    mount('edit-export-failed');
    expect(screen.getByText('Export failed')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByRole('progressbar', { name: 'Export progress' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Export cancelled')).toBeVisible();
  });
});
