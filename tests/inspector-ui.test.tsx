import { useState } from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StudioEditor } from '../src/inspector/StudioEditor';
import { Editable } from '../src/inspector/Editable';
// jsdom has no layout engine. Keep the resize-notification boundary inert;
// selection, DOM changes, history and interaction routing remain real.
beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
function Fixture() {
  const [count, setCount] = useState(0);
  return (
    <StudioEditor storyId="inspector-fixture">
      <Editable id="frame" name="Frame" container layout="flex" style={{ display: 'flex' }}>
        <Editable id="title" name="Heading" editableText source="qml/Recorder.qml">
          Capture
        </Editable>
        <button onClick={() => setCount(count + 1)}>Record {count}</button>
      </Editable>
    </StudioEditor>
  );
}

describe('real editing workflow', () => {
  it('keeps preview controls interactive, then edits text and restores it with undo', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Record 0' }));
    expect(screen.getByRole('button', { name: 'Record 1' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    // Selection begins after asynchronous draft hydration makes Edit active.
    await screen.findByRole('treeitem', { name: /Heading/ });
    fireEvent.pointerDown(screen.getByText('Capture'));
    const field = await screen.findByRole('textbox', { name: 'Layer text' });
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: 'New capture' } });
    fireEvent.blur(field);
    expect(document.querySelector('[data-editable-id="title"]')).toHaveTextContent('New capture');
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }));
    expect(document.querySelector('[data-editable-id="title"]')).toHaveTextContent('Capture');
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Record 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Record 1' }));
    expect(screen.getByRole('button', { name: 'Record 1' })).toBeInTheDocument();
  });
  it('adds a component only to an explicit container and restores removal through history', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Frame/ }));
    fireEvent.click(screen.getByRole('button', { name: '+ Button' }));
    await waitFor(() =>
      expect(document.querySelector('.studio-added-button')).toHaveTextContent('New button'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(document.querySelector('.studio-added-button')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }));
    expect(document.querySelector('.studio-added-button')).toHaveTextContent('New button');
  });
});

describe('authoring keyboard boundaries', () => {
  it('navigates an export disclosure without nudging the selected layer', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Heading/ }));
    const heading = document.querySelector<HTMLElement>('[data-editable-id="title"]')!;
    const margin = heading.style.marginTop;
    const trigger = screen.getByRole('button', { name: 'Export options' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('button', { name: 'Share' })).toHaveFocus();
    expect(heading.style.marginTop).toBe(margin);
  });
  it('intercepts simulated product keyboard actions only while editing', async () => {
    function KeyboardFixture() {
      const [count, setCount] = useState(0);
      return (
        <StudioEditor storyId="keyboard-fixture">
          <Editable id="control" name="Product control">
            <button
              onKeyDown={(event) => {
                if (event.key === 'Enter') setCount((value) => value + 1);
              }}
            >
              Action {count}
            </button>
          </Editable>
        </StudioEditor>
      );
    }
    render(<KeyboardFixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    await screen.findByRole('treeitem', { name: /Product control/ });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Action 0' }), { key: 'Enter' });
    expect(screen.getByRole('button', { name: 'Action 0' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Action 0' }), { key: 'Enter' });
    expect(screen.getByRole('button', { name: 'Action 1' })).toBeInTheDocument();
  });
});
