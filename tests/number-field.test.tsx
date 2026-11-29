import { useState, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NumberField } from '../src/components';
import { ThemeProvider } from '../src/tokens/theme';
import { Editor } from '../src/windows/Editor';

function ControlledField({
  initial = 160,
  committed,
  ...props
}: Omit<ComponentProps<typeof NumberField>, 'value' | 'onChange'> & {
  initial?: number;
  committed?: (value: number) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <ThemeProvider locale="en">
      <NumberField
        label="Audio bitrate"
        min={32}
        max={512}
        step={16}
        {...props}
        value={value}
        onChange={(next) => {
          setValue(next);
          committed?.(next);
        }}
      />
      <output aria-label="Canonical value">{value}</output>
      <button>After field</button>
    </ThemeProvider>
  );
}

describe('number field draft transactions', () => {
  it('allows clearing and typing 96 without min-clamping or committing each character', async () => {
    const committed = vi.fn();
    const user = userEvent.setup();
    render(<ControlledField committed={committed} />);
    const input = screen.getByRole('spinbutton', { name: 'Audio bitrate' });
    await user.clear(input);
    expect(input).toHaveDisplayValue('');
    await user.type(input, '96');
    expect(input).toHaveDisplayValue('96');
    expect(screen.getByLabelText('Canonical value')).toHaveTextContent('160');
    expect(committed).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Canonical value')).toHaveTextContent('96');
    await user.tab();
    expect(committed.mock.calls).toEqual([[96]]);
  });

  it('commits a completed edit once on blur', async () => {
    const committed = vi.fn();
    const user = userEvent.setup();
    render(<ControlledField committed={committed} />);
    const input = screen.getByRole('spinbutton', { name: 'Audio bitrate' });
    await user.clear(input);
    await user.type(input, '96');
    await user.click(screen.getByRole('button', { name: 'After field' }));
    expect(input).toHaveDisplayValue('96');
    expect(committed.mock.calls).toEqual([[96]]);
  });

  it.each(['', '-', '31', '513', '96oops', '1e2'])(
    'restores the canonical value instead of committing invalid draft %j',
    async (draft) => {
      const committed = vi.fn();
      const user = userEvent.setup();
      render(<ControlledField committed={committed} />);
      const input = screen.getByRole('spinbutton', { name: 'Audio bitrate' });
      await user.clear(input);
      if (draft) await user.type(input, draft);
      await user.keyboard('{Enter}');
      expect(input).toHaveDisplayValue('160');
      expect(committed).not.toHaveBeenCalled();
    },
  );

  it('keeps a focused draft across an external canonical change and cancels to the latest value', async () => {
    const committed = vi.fn();
    const user = userEvent.setup();
    const view = render(<NumberField label="Value" value={160} onChange={committed} />);
    const input = screen.getByRole('spinbutton', { name: 'Value' });
    await user.clear(input);
    await user.type(input, '96');
    view.rerender(<NumberField label="Value" value={192} onChange={committed} />);
    expect(input).toHaveDisplayValue('96');
    await user.keyboard('{Escape}');
    expect(input).toHaveDisplayValue('192');
    fireEvent.blur(input);
    expect(committed).not.toHaveBeenCalled();
  });

  it('does not write an untouched focus snapshot over a newer external value', async () => {
    const committed = vi.fn();
    const user = userEvent.setup();
    const view = render(<NumberField label="Value" value={160} onChange={committed} />);
    const input = screen.getByRole('spinbutton', { name: 'Value' });
    await user.click(input);
    view.rerender(<NumberField label="Value" value={192} onChange={committed} />);
    expect(input).toHaveDisplayValue('160');
    fireEvent.blur(input);
    expect(input).toHaveDisplayValue('192');
    expect(committed).not.toHaveBeenCalled();
  });

  it('accepts a standard decimal with the native Unicode minus normalization', async () => {
    const committed = vi.fn();
    const user = userEvent.setup();
    render(
      <ControlledField
        label="Gain"
        initial={0}
        min={-60}
        max={24}
        step={0.5}
        committed={committed}
      />,
    );
    const input = screen.getByRole('spinbutton', { name: 'Gain' });
    await user.clear(input);
    await user.type(input, '−1.5');
    await user.keyboard('{Enter}');
    expect(input).toHaveDisplayValue('-1.5');
    expect(committed.mock.calls).toEqual([[-1.5]]);
  });

  it('steps fractions without decimal drift and respects finite Home/End boundaries', async () => {
    const committed = vi.fn();
    const user = userEvent.setup();
    render(
      <ControlledField
        label="Duration"
        initial={0.2}
        min={0}
        max={0.5}
        step={0.1}
        committed={committed}
      />,
    );
    const input = screen.getByRole('spinbutton', { name: 'Duration' });
    await user.click(input);
    await user.keyboard('{ArrowUp}{ArrowUp}{End}{ArrowUp}{Home}{ArrowDown}');
    expect(input).toHaveDisplayValue('0');
    expect(input).toHaveAttribute('aria-valuemin', '0');
    expect(input).toHaveAttribute('aria-valuemax', '0.5');
    expect(input).toHaveAttribute('aria-valuenow', '0');
    expect(committed.mock.calls).toEqual([[0.3], [0.4], [0.5], [0]]);
    expect(screen.getByRole('button', { name: 'Decrease Duration' })).toBeDisabled();
  });

  it('applies a pointer step to a valid draft in one commit and does not step on pointer-down alone', async () => {
    const committed = vi.fn();
    const user = userEvent.setup();
    render(<ControlledField committed={committed} />);
    const input = screen.getByRole('spinbutton', { name: 'Audio bitrate' });
    await user.clear(input);
    await user.type(input, '96');
    const increase = screen.getByRole('button', { name: 'Increase Audio bitrate' });
    await user.pointer({ keys: '[MouseLeft>]', target: increase });
    expect(committed).not.toHaveBeenCalled();
    await user.pointer({ keys: '[/MouseLeft]', target: document.body });
    expect(committed).not.toHaveBeenCalled();
    await user.click(increase);
    expect(input).toHaveDisplayValue('112');
    expect(input).toHaveFocus();
    expect(committed.mock.calls).toEqual([[112]]);
  });

  it('exposes suffix or validation description and disables both editing and steppers', async () => {
    const committed = vi.fn();
    const user = userEvent.setup();
    const view = render(<ControlledField suffix="kbps" committed={committed} />);
    const input = screen.getByRole('spinbutton', { name: 'Audio bitrate' });
    expect(input).toHaveAccessibleDescription('kbps');
    view.rerender(
      <ControlledField
        suffix="kbps"
        errorText="Unsupported bitrate"
        disabled
        committed={committed}
      />,
    );
    expect(input).toHaveAccessibleDescription('Unsupported bitrate');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Increase Audio bitrate' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decrease Audio bitrate' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Increase Audio bitrate' }));
    expect(committed).not.toHaveBeenCalled();
  });

  it('reports only valid changed drafts as pending and clears the signal after cancellation', async () => {
    const pending = vi.fn();
    const user = userEvent.setup();
    render(<ControlledField onDraftChange={pending} />);
    const input = screen.getByRole('spinbutton', { name: 'Audio bitrate' });
    await user.clear(input);
    await user.type(input, '96');
    expect(pending).toHaveBeenLastCalledWith(true);
    await user.keyboard('{Escape}');
    expect(pending).toHaveBeenLastCalledWith(false);
    await user.clear(input);
    await user.type(input, '999');
    expect(pending).toHaveBeenLastCalledWith(false);
  });

  it('keeps spinbutton value semantics available while marking an invalid editable draft', async () => {
    const user = userEvent.setup();
    render(<ControlledField />);
    const input = screen.getByRole('spinbutton', { name: 'Audio bitrate' });
    await user.clear(input);
    await user.type(input, '999');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-valuenow', '999');
    await user.clear(input);
    await user.type(input, 'oops');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-valuenow', '160');
    expect(input).toHaveAttribute('aria-valuetext', 'oops');
    await user.keyboard('{Escape}');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveAttribute('aria-valuenow', '160');
  });

  it('lets an Editor Undo click commit a valid draft before undoing the entire edit', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    try {
      const user = userEvent.setup();
      render(
        <ThemeProvider locale="en">
          <Editor scenario="edit-selected-clip" manageClock={false} />
        </ThemeProvider>,
      );
      await user.click(screen.getByRole('button', { name: 'Linked selection' }));
      fireEvent.click(screen.getByRole('button', { name: /Summit Loop.mkv, V1/ }));
      const input = screen.getByRole('spinbutton', { name: 'Scale' });
      const undo = screen.getByRole('button', { name: 'Undo (Ctrl+Z)' });
      expect(undo).toBeDisabled();
      await user.clear(input);
      await user.type(input, '125');
      expect(input).toHaveDisplayValue('125');
      expect(undo).toBeEnabled();
      await user.click(undo);
      expect(input).toHaveDisplayValue('100');
      expect(undo).toBeDisabled();
      await user.click(screen.getByRole('button', { name: 'Redo (Ctrl+Shift+Z)' }));
      expect(input).toHaveDisplayValue('125');
      await user.click(undo);
      expect(input).toHaveDisplayValue('100');
      expect(undo).toBeDisabled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
