import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox, Slider } from '../src/components';
import { ThemeProvider } from '../src/tokens/theme';
import { COMPONENT_STYLE_SELECTORS } from '../src/inspector/componentStyles';

describe('native-drawn selection control contracts', () => {
  it('keeps the complete checkbox label interactive and controlled by its caller', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <Checkbox label="Include audio tracks" checked={false} onChange={onChange} />,
    );
    const input = screen.getByRole('checkbox', { name: 'Include audio tracks' });
    await user.click(screen.getByText('Include audio tracks'));
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(input).not.toBeChecked();
    rerender(<Checkbox label="Include audio tracks" checked onChange={onChange} />);
    expect(input).toBeChecked();
    input.focus();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(input).toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('retains native mixed semantics and lets the controlled fixture clear them on Space', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function MixedFixture() {
      const [checked, setChecked] = useState(false);
      const [mixed, setMixed] = useState(true);
      return (
        <Checkbox
          label="All audio sources"
          checked={checked}
          indeterminate={mixed}
          onChange={(next) => {
            onChange(next);
            setChecked(next);
            setMixed(false);
          }}
        />
      );
    }
    render(<MixedFixture />);
    const input = screen.getByRole('checkbox', { name: 'All audio sources' });
    expect(input).toBePartiallyChecked();
    await user.tab();
    expect(input).toHaveFocus();
    await user.keyboard(' ');
    expect(input).toBeChecked();
    expect(input).not.toBePartiallyChecked();
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('keeps disabled checked and mixed states inert and out of the Tab sequence', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <button>Before</button>
        <Checkbox label="Disabled checked" checked disabled onChange={onChange} />
        <Checkbox
          label="Disabled mixed"
          checked={false}
          indeterminate
          disabled
          onChange={onChange}
        />
        <button>After</button>
      </>,
    );
    await user.click(screen.getByText('Disabled checked'));
    await user.click(screen.getByText('Disabled mixed'));
    expect(screen.getByRole('checkbox', { name: 'Disabled checked' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Disabled mixed' })).toBePartiallyChecked();
    screen.getByRole('button', { name: 'Before' }).focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps labels as plain text and decorative drawing out of the accessible name', () => {
    render(<Checkbox label="Audio <live> & microphone" checked onChange={() => {}} />);
    const input = screen.getByRole('checkbox', { name: 'Audio <live> & microphone' });
    expect(input).toHaveAccessibleName('Audio <live> & microphone');
    expect(input.closest('label')?.querySelector('live')).toBeNull();
  });

  it('preserves the Inspector range target, native bounds and explicit style overrides', () => {
    const onChange = vi.fn();
    const { container } = render(
      <div data-exo-id="fixture.slider">
        <Slider
          label="Gain"
          value={12.5}
          min={10}
          max={20}
          step={2.5}
          onChange={onChange}
          style={{ width: 240, height: 34, borderRadius: 3 }}
        />
      </div>,
    );
    const input = screen.getByRole('slider', { name: 'Gain' });
    expect(
      container.querySelector(`[data-exo-id="fixture.slider"] ${COMPONENT_STYLE_SELECTORS.Slider}`),
    ).toBe(input);
    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveAttribute('type', 'range');
    expect(input).toHaveAttribute('min', '10');
    expect(input).toHaveAttribute('max', '20');
    expect(input).toHaveAttribute('step', '2.5');
    expect(input).toHaveStyle({ width: '240px', height: '34px', borderRadius: '3px' });
    fireEvent.change(input, { target: { value: '17.5' } });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(17.5);
  });

  it('propagates a changed appearance without emitting a selection event', () => {
    const onCheck = vi.fn();
    const onRange = vi.fn();
    const controls = (
      <>
        <Checkbox label="Audio" checked onChange={onCheck} />
        <Slider label="Gain" value={10} onChange={onRange} />
      </>
    );
    const { rerender } = render(
      <ThemeProvider theme="dark" accent="aqua">
        {controls}
      </ThemeProvider>,
    );
    const input = screen.getByRole('slider', { name: 'Gain' });
    rerender(
      <ThemeProvider theme="light" accent="magenta">
        {controls}
      </ThemeProvider>,
    );
    expect(screen.getByRole('checkbox', { name: 'Audio' })).toBeChecked();
    expect(input).toHaveValue('10');
    expect(onCheck).not.toHaveBeenCalled();
    expect(onRange).not.toHaveBeenCalled();
  });

  it('accepts presentation states without taking focus or changing the controlled input contract', () => {
    const onCheck = vi.fn();
    const onRange = vi.fn();
    const { rerender } = render(
      <>
        <Checkbox label="Audio" checked state="hover" onChange={onCheck} />
        <Slider label="Gain" value={25} state="pressed" onChange={onRange} />
      </>,
    );
    const checkbox = screen.getByRole('checkbox', { name: 'Audio' });
    const range = screen.getByRole('slider', { name: 'Gain' });
    expect(checkbox.closest('label')).toHaveAttribute('data-state', 'hover');
    expect(range.closest('label')).toHaveAttribute('data-state', 'pressed');
    expect(checkbox).toBeChecked();
    expect(range).toHaveValue('25');
    expect(checkbox).not.toHaveFocus();
    expect(range).not.toHaveFocus();
    rerender(
      <>
        <Checkbox label="Audio" checked disabled state="focused" onChange={onCheck} />
        <Slider label="Gain" value={25} disabled state="focused" onChange={onRange} />
      </>,
    );
    expect(checkbox).toBeDisabled();
    expect(range).toBeDisabled();
    expect(checkbox).not.toHaveFocus();
    expect(range).not.toHaveFocus();
    expect(onCheck).not.toHaveBeenCalled();
    expect(onRange).not.toHaveBeenCalled();
  });
});
