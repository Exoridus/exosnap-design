import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RecordSceneOverlay, moveSceneRect } from '../src/components/RecordSceneOverlay';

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
});
