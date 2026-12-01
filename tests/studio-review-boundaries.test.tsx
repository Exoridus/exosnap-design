import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Button } from '../src/components';
import { Editable } from '../src/inspector/Editable';
import { StudioEditor } from '../src/inspector/StudioEditor';
import { decodeShare } from '../src/inspector/format';
import type { DesignDocument } from '../src/inspector/types';

const storage = vi.hoisted(() => ({ draft: undefined as DesignDocument | undefined }));

vi.mock('../src/inspector/persistence', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/inspector/persistence')>()),
  loadDraft: vi.fn(async () => undefined),
  saveDraft: vi.fn(async (document: DesignDocument) => {
    storage.draft = structuredClone(document);
  }),
  listExperiments: vi.fn(async () => []),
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
  storage.draft = undefined;
  localStorage.clear();
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
});

function Fixture() {
  return (
    <StudioEditor storyId="review-boundaries" composition="custom">
      <Editable id="frame" name="Frame" container layout="flex">
        <Editable id="capture" name="Capture button" component="Button">
          <Button>Capture</Button>
        </Editable>
      </Editable>
    </StudioEditor>
  );
}

function shareCurrentDocument(): DesignDocument {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
  fireEvent.click(screen.getByRole('button', { name: 'Share' }));
  expect(window.location.hash).toMatch(/^#design=/);
  return decodeShare(window.location.hash);
}

describe('Studio preserves uncommitted input at editing boundaries', () => {
  it.each([
    {
      name: 'more than 30 criteria',
      invalid: Array.from({ length: 31 }, (_, index) => `Criterion ${index + 1}`).join('\n'),
      error: /30.*(?:criteria|lines)|(?:criteria|lines).*30/i,
    },
    {
      name: 'a criterion longer than 1,000 characters',
      invalid: 'x'.repeat(1001),
      error: /1,?000.*characters|characters.*1,?000/i,
    },
  ])(
    'retains $name, exports the prior document and commits a corrected value',
    async ({ invalid, error }) => {
      render(<Fixture />);
      fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
      await screen.findByRole('treeitem', { name: /Capture button/ });
      fireEvent.click(screen.getByText('Target handoff', { exact: true }));
      fireEvent.change(screen.getByLabelText('Target acceptance criteria'), {
        target: { value: 'Previously committed criterion' },
      });
      fireEvent.blur(screen.getByLabelText('Target acceptance criteria'));
      expect(shareCurrentDocument().target?.acceptanceCriteria).toEqual([
        'Previously committed criterion',
      ]);

      fireEvent.change(screen.getByLabelText('Target acceptance criteria'), {
        target: { value: invalid },
      });
      fireEvent.blur(screen.getByLabelText('Target acceptance criteria'));

      expect(screen.getByLabelText('Target acceptance criteria')).toHaveValue(invalid);
      expect(screen.getByRole('alert')).toHaveTextContent(error);
      expect(screen.getByLabelText('Target acceptance criteria')).toHaveAttribute(
        'aria-invalid',
        'true',
      );
      expect(shareCurrentDocument().target?.acceptanceCriteria).toEqual([
        'Previously committed criterion',
      ]);
      expect(screen.getByLabelText('Target acceptance criteria')).toHaveValue(invalid);

      fireEvent.change(screen.getByLabelText('Target acceptance criteria'), {
        target: { value: 'Corrected criterion\nSecond criterion' },
      });
      fireEvent.blur(screen.getByLabelText('Target acceptance criteria'));

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(shareCurrentDocument().target?.acceptanceCriteria).toEqual([
        'Corrected criterion',
        'Second criterion',
      ]);
      fireEvent(window, new Event('pagehide'));
      await waitFor(() =>
        expect(storage.draft?.target?.acceptanceCriteria).toEqual([
          'Corrected criterion',
          'Second criterion',
        ]),
      );
    },
  );

  it.each(['ctrlKey', 'metaKey'] as const)(
    'ends an active gesture before %s+Z so later movement and Escape cannot corrupt earlier history',
    async (modifier) => {
      const mounted = render(<Fixture />);
      fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
      fireEvent.click(await screen.findByRole('treeitem', { name: /Capture button/ }));
      fireEvent.change(screen.getByLabelText('Layer text'), {
        target: { value: 'First committed edit' },
      });
      fireEvent.change(screen.getByLabelText('Layer text'), {
        target: { value: 'Second committed edit' },
      });
      const layer = mounted.container.querySelector<HTMLElement>('[data-editable-id="capture"]')!;
      const handle = screen.getByTitle('Drag to adjust layout spacing');
      // jsdom has no layout or pointer capture. Keep real gesture listeners, keyboard
      // routing, document mutations and history; supply only their browser boundaries.
      layer.getBoundingClientRect = () => new DOMRect(10, 10, 100, 30);
      Object.defineProperty(layer, 'offsetWidth', { configurable: true, value: 100 });
      Object.defineProperty(layer, 'offsetHeight', { configurable: true, value: 30 });
      const pointers = new Set<number>();
      handle.setPointerCapture = (id) => void pointers.add(id);
      handle.hasPointerCapture = (id) => pointers.has(id);
      handle.releasePointerCapture = (id) => void pointers.delete(id);

      fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 100, clientY: 100 });
      fireEvent.pointerMove(handle, { pointerId: 1, clientX: 124, clientY: 100 });
      expect(layer.style.marginLeft).toBe('24px');
      fireEvent.keyDown(handle, { key: 'z', [modifier]: true });
      fireEvent.pointerMove(handle, { pointerId: 1, clientX: 148, clientY: 100 });
      fireEvent.keyDown(handle, { key: 'Escape' });
      fireEvent.pointerUp(handle, { pointerId: 1, button: 0, clientX: 148, clientY: 100 });

      expect(screen.getByRole('button', { name: 'First committed edit' })).toBeInTheDocument();
      expect(shareCurrentDocument().overrides.capture.style?.marginLeft).toBeUndefined();
      fireEvent.click(screen.getByRole('button', { name: '↷ Redo' }));
      expect(screen.getByRole('button', { name: 'Second committed edit' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: '↶ Undo' }));
      expect(screen.getByRole('button', { name: 'First committed edit' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: '↶ Undo' }));
      expect(screen.getByRole('button', { name: 'Capture' })).toBeInTheDocument();
    },
  );
});
