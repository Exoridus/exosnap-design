import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Button, Select } from '../src/components';
import { Editable } from '../src/inspector/Editable';
import { StudioEditor } from '../src/inspector/StudioEditor';
import { createDocument, cssSuggestions, parseDocument } from '../src/inspector/format';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
function Fixture() {
  const [value, setValue] = useState('MKV');
  return (
    <StudioEditor storyId="style-targets">
      <Editable
        id="action"
        name="NativeAction"
        component="Button"
        as="span"
        style={{ display: 'inline-flex' }}
      >
        <Button tone="primary">Record</Button>
      </Editable>
      <Editable id="format" name="NativeSelect" component="Select">
        <Select label="Container" value={value} onChange={setValue} options={['MKV', 'MP4']} />
      </Editable>
    </StudioEditor>
  );
}
describe('semantic component style targets', () => {
  it('applies new visual style edits to the real Button while keeping item order on the frame', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /NativeAction/ }));
    fireEvent.change(screen.getByLabelText('Padding'), { target: { value: '18px' } });
    fireEvent.change(screen.getByLabelText('Background Color'), { target: { value: '#123456' } });
    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '260px' } });
    fireEvent.change(screen.getByLabelText('Order'), { target: { value: '2' } });
    const button = screen.getByRole('button', { name: 'Record' });
    expect(button).toHaveStyle({ padding: '18px', width: '260px', backgroundColor: '#123456' });
    const frame = document.querySelector('[data-editable-id="action"]') as HTMLElement;
    expect(frame.style.padding).toBe('');
    expect(frame.style.order).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'Reset layer' }));
    expect(button.style.padding).toBe('');
  });
  it('styles a real Select without replacing its controlled value or handler', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /NativeSelect/ }));
    fireEvent.change(screen.getByLabelText('Font Size'), { target: { value: '21px' } });
    expect(screen.getByRole('combobox', { name: 'Container' }).style.fontSize).toBe('21px');
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Container' }), {
      target: { value: 'MP4' },
    });
    expect(screen.getByRole('combobox', { name: 'Container' })).toHaveValue('MP4');
  });
  it('preserves legacy frame styles and exports explicit component selectors', () => {
    const old = createDocument('style-targets');
    old.overrides.action = { style: { padding: '4px' } };
    expect(parseDocument(JSON.stringify(old))).toEqual(old);
    const input = JSON.parse(JSON.stringify(old));
    input.overrides.action = {
      component: 'Button',
      styleTarget: 'component',
      style: { padding: '18px', order: 2 },
    };
    const parsed = parseDocument(JSON.stringify(input));
    const css = cssSuggestions(parsed, [
      { id: 'action', name: 'NativeAction', component: 'Button' },
    ]);
    expect(css).toContain('[data-editable-id="action"] > .exo-button');
    expect(css).toContain('padding: 18px;');
    input.overrides.action.component = 'Text';
    expect(() => parseDocument(JSON.stringify(input))).toThrow(/style target/i);
  });
});
