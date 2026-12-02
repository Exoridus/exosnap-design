import { describe, expect, it } from 'vitest';
import { History } from '../src/inspector/history';

describe('cancelled design gestures', () => {
  it('restores the original document after intermediate movement without adding an undo step', () => {
    const history = new History({ width: 100, label: 'Capture' });
    history.set({ width: 100, label: 'Record' });
    history.begin();
    history.set({ width: 120, label: 'Record' });
    history.set({ width: 164, label: 'Record' });
    expect(history.cancel()).toEqual({ width: 100, label: 'Record' });
    expect(history.undo()).toEqual({ width: 100, label: 'Capture' });
    expect(history.canUndo).toBe(false);
  });

  it('retains the available redo branch when a new gesture is cancelled', () => {
    const history = new History({ width: 100 });
    history.set({ width: 140 });
    history.undo();
    history.begin();
    history.set({ width: 180 });
    history.cancel();
    expect(history.canRedo).toBe(true);
    expect(history.redo()).toEqual({ width: 140 });
  });

  it('does not offer an undo for focusing an unchanged property field', () => {
    const history = new History({ label: 'Capture' });
    history.begin();
    expect(history.canUndo).toBe(false);
    history.set({ label: 'Record' });
    expect(history.canUndo).toBe(true);
    history.commit();
    expect(history.undo()).toEqual({ label: 'Capture' });
  });
});
