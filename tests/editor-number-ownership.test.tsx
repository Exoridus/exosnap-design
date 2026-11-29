import { useLayoutEffect, useReducer } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Editor } from '../src/windows/Editor';
import { ThemeProvider } from '../src/tokens/theme';
import { createEditorState, editorReducer, type EditorState } from '../src/mocks/editor';

const captureDescriptor = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  'setPointerCapture',
);
const hitTestDescriptor = Object.getOwnPropertyDescriptor(document, 'elementsFromPoint');

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  // jsdom has no pointer capture or layout hit testing. Real event ordering and reducers remain intact.
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => {},
  });
  Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: () => [] });
});
afterAll(() => {
  vi.unstubAllGlobals();
  if (captureDescriptor)
    Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', captureDescriptor);
  else Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture');
  if (hitTestDescriptor) Object.defineProperty(document, 'elementsFromPoint', hitTestDescriptor);
  else Reflect.deleteProperty(document, 'elementsFromPoint');
});

function mount(selection = ['video-3']) {
  let latest: EditorState;
  function Session() {
    const [state, dispatch] = useReducer(editorReducer, {
      ...createEditorState('edit-selected-clip'),
      linked: false,
      snapping: false,
      selection,
    });
    useLayoutEffect(() => {
      latest = state;
    }, [state]);
    return (
      <ThemeProvider locale="en">
        <Editor state={state} dispatch={dispatch} manageClock={false} />
      </ThemeProvider>
    );
  }
  const view = render(<Session />);
  return {
    ...view,
    state: () => latest,
    clip: (id: string) => latest.document.clips.find((clip) => clip.id === id)!,
    content: (id: string) =>
      view.container.querySelector<HTMLButtonElement>(
        `[data-editable-id="editor.clip.${id}"] .editor-clip-content`,
      )!,
  };
}

describe('Editor owns numeric drafts before pointer selection changes', () => {
  it('commits Scale to the original video before selecting another video and undoes it once', async () => {
    const session = mount();
    const user = userEvent.setup();
    const scale = screen.getByRole('spinbutton', { name: 'Scale' });
    await user.clear(scale);
    await user.type(scale, '125');
    expect(session.clip('video-3').scale).toBe(100);
    await user.click(session.content('video-1'));
    expect(session.clip('video-3').scale).toBe(125);
    expect(session.clip('video-1').scale).toBe(100);
    expect(session.state().selection).toEqual(['video-1']);
    expect(session.state().past).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' }));
    expect(session.clip('video-3').scale).toBe(100);
    expect(session.clip('video-1').scale).toBe(100);
    expect(session.state().past).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Redo (Ctrl+Shift+Z)' }));
    expect(session.clip('video-3').scale).toBe(125);
    expect(session.clip('video-1').scale).toBe(100);
  });

  it.each(['audio', 'empty lane', 'additive video'] as const)(
    'finishes the original video draft before %s selection unmounts its fields',
    async (destination) => {
      const session = mount();
      const user = userEvent.setup();
      const scale = screen.getByRole('spinbutton', { name: 'Scale' });
      await user.clear(scale);
      await user.type(scale, '125');
      if (destination === 'audio') await user.click(session.content('audio-1'));
      else if (destination === 'empty lane')
        await user.click(session.container.querySelector<HTMLElement>('.editor-track-drop-area')!);
      else {
        await user.keyboard('{Shift>}');
        await user.click(session.content('video-1'));
        await user.keyboard('{/Shift}');
      }
      expect(session.clip('video-3').scale).toBe(125);
      expect(session.clip('video-1').scale).toBe(100);
      expect(session.clip('audio-1').scale).toBe(100);
      expect(session.state().past).toHaveLength(1);
      expect(session.state().selection).toEqual(
        destination === 'audio'
          ? ['audio-1']
          : destination === 'empty lane'
            ? []
            : ['video-3', 'video-1'],
      );
    },
  );

  it.each([['audio-3'], ['audio-2', 'audio-3']])(
    'commits gain to the original audio target set %j before selecting another audio clip',
    async (...selection) => {
      const session = mount(selection);
      const user = userEvent.setup();
      const gain = screen.getByRole('spinbutton', { name: /Audio gain/ });
      await user.clear(gain);
      await user.type(gain, '-6');
      await user.click(session.content('audio-1'));
      for (const id of selection) expect(session.clip(id).gain).toBe(-6);
      expect(session.clip('audio-1').gain).toBe(0);
      expect(session.state().selection).toEqual(['audio-1']);
      expect(session.state().past).toHaveLength(1);
    },
  );

  it.each(['', '999'])(
    'cancels invalid Scale draft %j while keeping the new selection and canonical values',
    async (draft) => {
      const session = mount();
      const user = userEvent.setup();
      const scale = screen.getByRole('spinbutton', { name: 'Scale' });
      await user.clear(scale);
      if (draft) await user.type(scale, draft);
      await user.click(session.content('video-1'));
      expect(session.clip('video-3').scale).toBe(100);
      expect(session.clip('video-1').scale).toBe(100);
      expect(session.state().selection).toEqual(['video-1']);
      expect(session.state().past).toHaveLength(0);
      expect(screen.getByRole('spinbutton', { name: 'Scale' })).toHaveDisplayValue('100');
    },
  );

  it('finishes a draft before another clip trim handle changes the selected owner', async () => {
    const session = mount();
    const user = userEvent.setup();
    const scale = screen.getByRole('spinbutton', { name: 'Scale' });
    await user.clear(scale);
    await user.type(scale, '125');
    const handle = session.container.querySelector<HTMLButtonElement>(
      '[data-editable-id="editor.clip.video-1"] .editor-trim-start',
    )!;
    await user.click(handle);
    expect(session.clip('video-3').scale).toBe(125);
    expect(session.clip('video-1').scale).toBe(100);
    expect(session.state().selection).toEqual(['video-1']);
    expect(session.state().past).toHaveLength(1);
  });

  it.each(['duration', 'start'] as const)(
    'starts a same-clip gesture from the newly committed %s and keeps two undo transactions',
    async (field) => {
      const session = mount();
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: /^Timing/ }));
      const input = screen.getByRole('spinbutton', {
        name: field === 'duration' ? 'Duration (s)' : 'Start (s)',
      });
      await user.clear(input);
      await user.type(input, field === 'duration' ? '40' : '200');
      expect(session.state().past).toHaveLength(0);
      const target =
        field === 'duration'
          ? session.container.querySelector<HTMLButtonElement>(
              '[data-editable-id="editor.clip.video-3"] .editor-trim-end',
            )!
          : session.content('video-3');
      await user.pointer({ target, keys: '[MouseLeft>]', coords: { clientX: 100, clientY: 20 } });
      await user.pointer({ target, coords: { clientX: 105, clientY: 20 } });
      await user.pointer({ target, keys: '[/MouseLeft]', coords: { clientX: 105, clientY: 20 } });
      const result = session.clip('video-3')[field];
      expect(result).toBeGreaterThan(field === 'duration' ? 40 : 200);
      expect(result).toBeLessThan(field === 'duration' ? 45 : 210);
      expect(session.state().past).toHaveLength(2);
      await user.click(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' }));
      expect(session.clip('video-3')[field]).toBe(field === 'duration' ? 40 : 200);
      await user.click(screen.getByRole('button', { name: 'Undo (Ctrl+Z)' }));
      expect(session.clip('video-3')[field]).toBe(field === 'duration' ? 64 : 95.2);
      expect(session.state().past).toHaveLength(0);
    },
  );
});
