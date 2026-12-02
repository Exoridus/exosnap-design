import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Workbench } from '../src/workflows/Workbench';
import { ScenarioComposition } from '../src/workflows/ScenarioComposition';
import { decodeShare } from '../src/inspector/format';
import { StudioEditor } from '../src/inspector/StudioEditor';
import { Editable } from '../src/inspector/Editable';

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
beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

function Fixture() {
  return (
    <Workbench navigation globals={{ locale: 'en' }}>
      <ScenarioComposition scene={{ surface: 'record', scenario: 'ready' }} />
    </Workbench>
  );
}
function share() {
  fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
  fireEvent.click(screen.getByRole('button', { name: /^Share$/ }));
  return decodeShare(window.location.hash);
}

describe('bundled development Targets in the existing Studio', () => {
  it('opens a proposed source-backed Target without changing Current or writing local Targets', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: /^Targets$/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Setup and updates/ }));
    await screen.findByText('v0.12 development');
    await waitFor(() => expect(share()).toHaveProperty('development.version', '0.12'));
    expect(screen.getByLabelText('Target review state')).toHaveTextContent('Proposed');
    fireEvent.click(screen.getByRole('button', { name: 'Target options' }));
    expect(screen.getByRole('button', { name: 'Delete target' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Record approval…' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Target options' }));
    fireEvent.click(screen.getByRole('button', { name: /^Current$/ }));
    expect(share()).not.toHaveProperty('development');
    expect(screen.queryByText('v0.12 development')).not.toBeInTheDocument();
  });

  it('authors an explicit development state change as one undoable scene change', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: /^Targets$/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Setup and updates/ }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Open target in Lab' })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open target in Lab' }));
    await waitFor(() =>
      expect(screen.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'lab'),
    );
    fireEvent.change(screen.getByLabelText('Product scenario'), {
      target: { value: 'v012-install-machine' },
    });
    await waitFor(() => expect(share().scene?.scenario).toBe('v012-install-machine'));
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }));
    expect(share().scene?.scenario).toBe('v012-install');
    fireEvent.click(screen.getByRole('button', { name: /Redo/ }));
    expect(share().scene?.scenario).toBe('v012-install-machine');
  });
});

it('keeps the narrow layer tree available while arrowing and opens Properties on activation', async () => {
  const previous = window.matchMedia;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: true,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  try {
    render(
      <StudioEditor
        storyId="narrow-tree-qualification"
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
      </StudioEditor>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(await screen.findByRole('button', { name: 'View settings' }));
    fireEvent.click(screen.getByRole('button', { name: /^Layers$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'View settings' }));
    const tree = await screen.findByRole('tree', { name: 'Editable layers' });
    const first = within(tree).getByRole('treeitem', { name: /First layer/ });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    const second = within(screen.getByRole('tree')).getByRole('treeitem', { name: /Second layer/ });
    expect(second).toHaveFocus();
    fireEvent.click(second);
    expect(await screen.findByLabelText('Layer text')).toHaveValue('Second');
    expect(screen.queryByRole('tree')).not.toBeInTheDocument();
  } finally {
    window.matchMedia = previous;
  }
});
