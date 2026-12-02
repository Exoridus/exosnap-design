import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../src/components';
import { Editable } from '../src/inspector/Editable';
import { PropertyInput } from '../src/inspector/PropertyInput';
import { StudioEditor } from '../src/inspector/StudioEditor';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe('property input drafts', () => {
  it('keeps a typed negative fraction through canonical numeric echoes and one undo transaction', async () => {
    const user = userEvent.setup();
    const mounted = render(
      <StudioEditor storyId="property-input-fraction">
        <Editable id="frame" name="Frame" container layout="flex">
          <Editable id="capture" name="Capture button" component="Button">
            <Button>Capture</Button>
          </Editable>
        </Editable>
      </StudioEditor>,
    );
    await user.click(screen.getByRole('button', { name: 'Edit design' }));
    await user.click(await screen.findByRole('treeitem', { name: /Capture button/ }));
    const input = screen.getByRole('textbox', { name: 'Margin Left', exact: true });
    const layer = mounted.container.querySelector<HTMLElement>('[data-editable-id="capture"]')!;

    await user.type(input, '-0.5');

    expect(input).toHaveValue('-0.5');
    expect(layer.style.marginLeft).toBe('-0.5px');
    await user.tab();
    await user.click(screen.getByRole('button', { name: '↶ Undo' }));
    expect(layer.style.marginLeft).toBe('');
    await user.click(screen.getByRole('button', { name: '↷ Redo' }));
    expect(layer.style.marginLeft).toBe('-0.5px');
  });

  it('retains an incomplete local draft until blur, then displays the latest canonical value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const mounted = render(<PropertyInput aria-label="Width" value="24" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Width' });
    await user.click(input);
    await user.keyboard('{End}px-');
    expect(input).toHaveValue('24px-');
    mounted.rerender(<PropertyInput aria-label="Width" value="48" onChange={onChange} />);

    expect(input).toHaveValue('24px-');
    const changesBeforeBlur = onChange.mock.calls.length;
    await user.tab();
    expect(input).toHaveValue('48');
    expect(onChange).toHaveBeenCalledTimes(changesBeforeBlur);
  });

  it('follows a canonical update while focused but untouched without emitting an edit on blur', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const mounted = render(<PropertyInput aria-label="Width" value="24" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Width' });
    await user.click(input);
    mounted.rerender(<PropertyInput aria-label="Width" value="48" onChange={onChange} />);

    expect(input).toHaveValue('48');
    await user.tab();
    expect(input).toHaveValue('48');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('starts a new untouched focus session after discarding an invalid draft', async () => {
    const user = userEvent.setup();
    const mounted = render(<PropertyInput aria-label="Gap" value="12" />);
    const input = screen.getByRole('textbox', { name: 'Gap' });
    await user.click(input);
    fireEvent.change(input, { target: { value: 'calc(' } });
    await user.tab();
    expect(input).toHaveValue('12');
    await user.click(input);
    mounted.rerender(<PropertyInput aria-label="Gap" value="20" />);

    expect(input).toHaveValue('20');
  });
});
