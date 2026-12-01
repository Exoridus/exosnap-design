import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  RecordSceneOverlay,
  moveSceneRect,
  type RecordSceneOverlayProps,
} from '../src/components/RecordSceneOverlay';

function pointerFixture() {
  const change = vi.fn();
  const props: RecordSceneOverlayProps = {
    label: 'Webcam overlay',
    rect: { x: 0.2, y: 0.3, width: 0.25, height: 0.2 },
    editable: true,
    selected: true,
    onSelect: () => {},
    onRectChange: change,
    onRemove: () => {},
    onContextMenu: () => {},
    children: 'Fixture',
  };
  const view = render(
    <div>
      <RecordSceneOverlay {...props} />
    </div>,
  );
  const frame = screen.getByRole('group', { name: 'Webcam overlay' });
  // jsdom does not lay out the stage or implement pointer capture. The component
  // still receives real React pointer events and owns its actual draft state.
  vi.spyOn(frame.parentElement!, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 1000,
    bottom: 500,
    width: 1000,
    height: 500,
    toJSON: () => ({}),
  });
  for (const element of [frame, ...frame.querySelectorAll<HTMLElement>('[data-corner]')]) {
    const captured = new Set<number>();
    Object.assign(element, {
      setPointerCapture: (id: number) => captured.add(id),
      hasPointerCapture: (id: number) => captured.has(id),
      releasePointerCapture: (id: number) => captured.delete(id),
    });
  }
  return {
    frame,
    props,
    change,
    rerender: (patch: Partial<RecordSceneOverlayProps>) =>
      view.rerender(
        <div>
          <RecordSceneOverlay {...props} {...patch} />
        </div>,
      ),
  };
}

describe('native scene placement', () => {
  it.each([
    { corner: undefined, expected: { x: 0.3, y: 0.4, width: 0.25, height: 0.2 } },
    { corner: 2, expected: { x: 0.2, y: 0.3, width: 0.35, height: 0.3 } },
  ])(
    'keeps a pointer draft and commits once on release (corner $corner)',
    ({ corner, expected }) => {
      const { frame, change } = pointerFixture();
      const target =
        corner === undefined ? frame : frame.querySelector(`[data-corner="${corner}"]`)!;
      fireEvent.pointerDown(target, { pointerId: 7, button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(frame, { pointerId: 7, clientX: 400, clientY: 250 });
      expect(change).not.toHaveBeenCalled();
      expect(parseFloat(frame.style.left)).toBeCloseTo(expected.x * 100);
      expect(parseFloat(frame.style.width)).toBeCloseTo(expected.width * 100);
      fireEvent.pointerUp(frame, { pointerId: 7, clientX: 400, clientY: 250 });
      expect(change).toHaveBeenCalledTimes(1);
      expect(change.mock.calls[0][0]).toMatchObject({
        x: expect.closeTo(expected.x),
        y: expect.closeTo(expected.y),
        width: expect.closeTo(expected.width),
        height: expect.closeTo(expected.height),
      });
      fireEvent.lostPointerCapture(frame, { pointerId: 7 });
      fireEvent.pointerUp(frame, { pointerId: 7 });
      expect(change).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['pointerCancel', 'lostPointerCapture'] as const)(
    'discards a draft after %s and follows the newest canonical geometry',
    (event) => {
      const { frame, change, rerender } = pointerFixture();
      fireEvent.pointerDown(frame, { pointerId: 7, button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(frame, { pointerId: 7, clientX: 400, clientY: 250 });
      rerender({ rect: { x: 0.1, y: 0.15, width: 0.2, height: 0.25 } });
      fireEvent[event](frame, { pointerId: 7 });
      expect(change).not.toHaveBeenCalled();
      expect(frame).toHaveStyle({ left: '10%', top: '15%', width: '20%', height: '25%' });
      fireEvent.pointerUp(frame, { pointerId: 7 });
      expect(change).not.toHaveBeenCalled();
    },
  );

  it('discards a draft when the source becomes locked and ignores the remaining release', () => {
    const { frame, change, rerender } = pointerFixture();
    fireEvent.pointerDown(frame, { pointerId: 7, button: 0, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(frame, { pointerId: 7, clientX: 400, clientY: 250 });
    rerender({ editable: false });
    expect(frame).toHaveStyle({ left: '20%', top: '30%' });
    rerender({ editable: true });
    fireEvent.pointerUp(frame, { pointerId: 7 });
    expect(change).not.toHaveBeenCalled();
  });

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
});
