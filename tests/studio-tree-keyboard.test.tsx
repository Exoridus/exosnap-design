import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Editable } from '../src/inspector/Editable';
import { StudioEditor } from '../src/inspector/StudioEditor';

vi.mock('../src/inspector/persistence', async (original) => ({
  ...(await original<typeof import('../src/inspector/persistence')>()),
  loadDraft: vi.fn(async () => undefined),
  saveDraft: vi.fn(async () => {}),
  listExperiments: vi.fn(async () => []),
}));
vi.mock('../src/targets/persistence', async (original) => ({
  ...(await original<typeof import('../src/targets/persistence')>()),
  listTargets: vi.fn(async () => []),
}));

const originalMatchMedia = window.matchMedia;
beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: true,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

function Fixture() {
  return (
    <StudioEditor
      storyId="keyboard-tree-fixture"
      enabled
      toolbarView={<span>Appearance controls</span>}
    >
      <Editable id="frame" name="Frame" container>
        <Editable id="first" name="First layer" editableText>
          First
        </Editable>
        <Editable id="second" name="Second layer" editableText>
          Second
        </Editable>
      </Editable>
    </StudioEditor>
  );
}

async function openLayers(user: ReturnType<typeof userEvent.setup>) {
  await waitFor(() => expect(screen.getByTestId('studio-editor')).toHaveClass('is-editing'));
  await user.click(screen.getByRole('button', { name: 'View settings' }));
  await user.click(screen.getByRole('button', { name: /^Layers$/ }));
  await user.click(screen.getByRole('button', { name: 'View settings' }));
  return screen.getByRole('tree', { name: 'Editable layers' });
}

describe('responsive layer tree keyboard focus', () => {
  it.each(['{Enter}', ' '])(
    'moves keyboard focus into the inspector when %s replaces the narrow tree',
    async (key) => {
      const user = userEvent.setup();
      render(<Fixture />);
      const tree = await openLayers(user);
      const first = within(tree).getByRole('treeitem', { name: /First layer/ });
      first.focus();
      await user.keyboard('{ArrowDown}');
      const second = within(tree).getByRole('treeitem', { name: /Second layer/ });
      expect(second).toHaveFocus();
      expect(second).toHaveAttribute('aria-selected', 'true');
      await user.keyboard(key);

      const inspector = screen.getByRole('complementary', { name: 'Design inspector' });
      expect(inspector.contains(document.activeElement)).toBe(true);
      expect(screen.queryByRole('tree')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Layer text')).toHaveValue('Second');
    },
  );

  it('opens the inspector for a canvas selection after a clamped tree navigation key', async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    const tree = await openLayers(user);
    within(tree).getByRole('treeitem', { name: /Frame/ }).focus();
    await user.keyboard('{End}{ArrowDown}');
    expect(within(tree).getByRole('treeitem', { name: /Second layer/ })).toHaveFocus();
    fireEvent.pointerDown(document.querySelector('[data-editable-id="first"]')!);

    expect(screen.getByRole('complementary', { name: 'Design inspector' })).toBeVisible();
    expect(screen.queryByRole('tree')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Layer text')).toHaveValue('First');
    expect(document.querySelector('.studio-canvas')).toHaveFocus();
  });

  it('keeps focus in the visible wide tree when selecting with the pointer', async () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    const user = userEvent.setup();
    render(<Fixture />);
    const tree = await screen.findByRole('tree', { name: 'Editable layers' });
    const first = within(tree).getByRole('treeitem', { name: /First layer/ });
    await user.click(first);

    expect(first).toHaveFocus();
    expect(screen.getByRole('tree')).toBeVisible();
    expect(screen.getByLabelText('Layer text')).toHaveValue('First');
  });
});
