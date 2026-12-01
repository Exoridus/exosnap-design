import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  RecordSceneOverlay,
  moveSceneRect,
  type SceneRect,
} from '../src/components/RecordSceneOverlay';

const initialRect = { x: 0.3, y: 0.3, width: 0.4, height: 0.3 };

function placementFixture() {
  const change = vi.fn();
  const scene = (rect: SceneRect = initialRect, editable = true) => (
    <div>
      <RecordSceneOverlay
        label="Webcam overlay"
        rect={rect}
        editable={editable}
        selected
        onSelect={() => {}}
        onRectChange={change}
        onRemove={() => {}}
        onContextMenu={() => {}}
      >
        Fixture
      </RecordSceneOverlay>
    </div>
  );
  const view = render(scene());
  const frame = screen.getByRole('group', { name: 'Webcam overlay' });
  // jsdom has no layout or pointer capture. Keep placement and event handling real.
  frame.parentElement!.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500);
  for (const element of [frame, ...frame.querySelectorAll<HTMLElement>('[data-corner]')]) {
    const pointers = new Set<number>();
    element.setPointerCapture = (id) => void pointers.add(id);
    element.hasPointerCapture = (id) => pointers.has(id);
    element.releasePointerCapture = (id) => void pointers.delete(id);
  }
  return { ...view, frame, change, scene };
}

describe('native scene placement', () => {
  it('keeps source-normalized movement bounded and retains the opposite resize corner', () => {
    const rect = { x: 0.6, y: 0.5, width: 0.3, height: 0.2 };
    expect(moveSceneRect(rect, 2, -2)).toEqual({ ...rect, x: 0.7, y: 0 });
    const grown = moveSceneRect(rect, -0.1, -0.1, 0);
    expect(grown.x + grown.width).toBeCloseTo(rect.x + rect.width);
    expect(grown.y + grown.height).toBeCloseTo(rect.y + rect.height);
    expect(grown.width).toBeCloseTo(0.4);
    expect(moveSceneRect(rect, -4, -4, 2).height).toBeCloseTo(0.05);
  });
  it('supports precise keyboard movement, resize, context menu and removal, guarding locked items', () => {
    const change = vi.fn(),
      remove = vi.fn(),
      menu = vi.fn();
    const props = {
      label: 'Webcam overlay',
      rect: { x: 0.6, y: 0.5, width: 0.3, height: 0.2 },
      editable: true,
      selected: true,
      onSelect: vi.fn(),
      onRectChange: change,
      onRemove: remove,
      onContextMenu: menu,
      children: 'Fixture',
    };
    const view = render(<RecordSceneOverlay {...props} />);
    const frame = screen.getByRole('group', { name: 'Webcam overlay' });
    fireEvent.keyDown(frame, { key: 'ArrowLeft', ctrlKey: true });
    expect(change).toHaveBeenLastCalledWith({ ...props.rect, x: 0.59 });
    fireEvent.keyDown(frame, { key: 'ArrowRight', shiftKey: true });
    expect(change).toHaveBeenLastCalledWith({ ...props.rect, width: 0.32 });
    fireEvent.keyDown(frame, { key: 'F10', shiftKey: true });
    expect(menu).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(frame, { key: 'Delete' });
    expect(remove).toHaveBeenCalledTimes(1);
    view.rerender(<RecordSceneOverlay {...props} editable={false} />);
    fireEvent.keyDown(frame, { key: 'Delete' });
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['move', undefined, { x: 0.4, y: 0.4, width: 0.4, height: 0.3 }, '40%', '40%', '40%', '30%'],
    ['resize', 2, { x: 0.3, y: 0.3, width: 0.5, height: 0.4 }, '30%', '30%', '50%', '40%'],
  ] as const)(
    'previews a pointer %s and commits the final rectangle only once on release',
    (_action, corner, expected, left, top, width, height) => {
      const { frame, change, rerender, scene } = placementFixture();
      const target =
        corner === undefined
          ? frame
          : frame.querySelector<HTMLElement>(`[data-corner="${corner}"]`)!;
      fireEvent.pointerDown(target, { pointerId: 1, button: 0, clientX: 400, clientY: 200 });
      fireEvent.pointerMove(target, { pointerId: 1, clientX: 450, clientY: 225 });
      fireEvent.pointerMove(target, { pointerId: 1, clientX: 500, clientY: 250 });
      expect(frame).toHaveStyle({ left, top, width, height });
      expect(change).not.toHaveBeenCalled();

      fireEvent.pointerUp(target, { pointerId: 1, button: 0, clientX: 500, clientY: 250 });
      expect(change).toHaveBeenCalledExactlyOnceWith(expected);
      rerender(scene(expected));
      fireEvent.lostPointerCapture(target, { pointerId: 1 });
      expect(frame).toHaveStyle({ left, top, width, height });
      expect(change).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['pointerCancel', 'lostPointerCapture'] as const)(
    'discards the pointer draft on %s and follows the latest caller rectangle',
    (event) => {
      const { frame, change, rerender, scene } = placementFixture();
      fireEvent.pointerDown(frame, { pointerId: 1, button: 0, clientX: 400, clientY: 200 });
      fireEvent.pointerMove(frame, { pointerId: 1, clientX: 500, clientY: 250 });
      const latest = { x: 0.1, y: 0.2, width: 0.2, height: 0.2 };
      rerender(scene(latest));
      expect(frame).toHaveStyle({ left: '40%', top: '40%' });

      fireEvent[event](frame, { pointerId: 1 });
      expect(frame).toHaveStyle({ left: '10%', top: '20%', width: '20%', height: '20%' });
      expect(change).not.toHaveBeenCalled();
      fireEvent.pointerUp(frame, { pointerId: 1, button: 0, clientX: 500, clientY: 250 });
      expect(change).not.toHaveBeenCalled();
    },
  );

  it('cancels the draft when the overlay becomes locked', () => {
    const { frame, change, rerender, scene } = placementFixture();
    fireEvent.pointerDown(frame, { pointerId: 1, button: 0, clientX: 400, clientY: 200 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 500, clientY: 250 });
    rerender(scene(initialRect, false));
    expect(frame).toHaveStyle({ left: '30%', top: '30%' });
    fireEvent.pointerUp(frame, { pointerId: 1, button: 0, clientX: 500, clientY: 250 });
    expect(change).not.toHaveBeenCalled();
    rerender(scene());
    expect(frame).toHaveStyle({ left: '30%', top: '30%' });
  });
});
