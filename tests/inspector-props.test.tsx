import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Button, TextField } from '../src/components';
import { Editable } from '../src/inspector/Editable';
import { StudioEditor } from '../src/inspector/StudioEditor';
import { createDocument, cssSuggestions, parseDocument } from '../src/inspector/format';
import { appliedComponentProps, validateComponentProps } from '../src/inspector/componentProps';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
describe('safe component property contract', () => {
  it('validates component enums and types while retaining supported legacy v1 fields', () => {
    expect(
      validateComponentProps('Button', { tone: 'destructive', size: 'compact', disabled: true }),
    ).toEqual({ tone: 'destructive', size: 'compact', disabled: true });
    expect(() => validateComponentProps('Button', { tone: 'external-css-class' })).toThrow();
    expect(() => validateComponentProps('Button', { disabled: 'false' })).toThrow();
    expect(() => validateComponentProps('Badge', { size: 'large' })).toThrow();
    expect(() => validateComponentProps('NumberField', { min: 20, max: 10 })).toThrow();
    for (const props of [
      { onClick: 'alert(1)' },
      { href: 'javascript:alert(1)' },
      { style: 'url(https://example.invalid)' },
    ])
      expect(() => validateComponentProps('Button', props)).toThrow();
    const old = createDocument('test');
    old.overrides.button = { props: { variant: 'primary', size: 'large', disabled: false } };
    expect(parseDocument(JSON.stringify(old)).overrides.button.props).toEqual(
      old.overrides.button.props,
    );
    expect(() =>
      parseDocument(
        JSON.stringify({
          ...old,
          overrides: { button: { component: 'Button', props: { tone: 'unknown' } } },
        }),
      ),
    ).toThrow();
  });
  it('preserves inert legacy records but rejects incompatible typed components', () => {
    const old = createDocument('test');
    old.overrides.button = {
      props: { variant: 'old-custom-variant', size: 12, disabled: 'legacy', checked: 'yes' },
    };
    expect(parseDocument(JSON.stringify(old))).toEqual(old);
    expect(appliedComponentProps('Button', old.overrides.button.props)).toEqual({});
    old.added = [{ id: 'added', parentId: 'frame', component: 'Badge', text: 'Status' }];
    old.overrides.added = { component: 'Button', props: { size: 'large' } };
    expect(() => parseDocument(JSON.stringify(old))).toThrow(/descriptor/);
  });
  it('includes component changes with stable source references in handoff suggestions', () => {
    const document = createDocument('test');
    document.overrides.button = {
      component: 'Button',
      props: { tone: 'destructive', disabled: true },
    };
    const css = cssSuggestions(document, [
      { id: 'button', name: 'Record', source: 'qml/RecordButton.qml' },
    ]);
    expect(css).toContain('qml/RecordButton.qml');
    expect(css).toContain('Button props: {"tone":"destructive","disabled":true}');
  });
  it('preserves required accessible names when typed or legacy overrides contain blank labels', () => {
    for (const component of ['IconButton', 'Slider']) {
      expect(() => validateComponentProps(component, { label: '' })).toThrow();
      expect(() => validateComponentProps(component, { label: '   ' })).toThrow();
      expect(appliedComponentProps(component, { label: '' })).toEqual({});
      expect(appliedComponentProps(component, { label: '   ' })).toEqual({});
      expect(appliedComponentProps(component, { label: 'Capture volume' })).toEqual({
        label: 'Capture volume',
      });
    }
  });
});

function Fixture() {
  const [clicks, setClicks] = useState(0);
  const [text, setText] = useState('Application state');
  return (
    <StudioEditor storyId="component-props">
      <Editable id="frame" name="Authoring frame" container layout="flex">
        <Editable
          id="native.button"
          name="Native record button"
          component="Button"
          editableText
          as="span"
        >
          <Button tone="primary" size="large" onClick={() => setClicks(clicks + 1)}>
            Record {clicks}
          </Button>
        </Editable>
        <Editable id="native.field" name="Native input" component="TextField">
          <TextField label="Output name" value={text} onChange={setText} />
        </Editable>
      </Editable>
    </StudioEditor>
  );
}
describe('component property authoring', () => {
  it('changes the actual child props, resets them, and preserves its original click handler', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Native record button/ }));
    fireEvent.change(screen.getByLabelText('Component Tone'), { target: { value: 'destructive' } });
    fireEvent.change(screen.getByLabelText('Component Size'), { target: { value: 'compact' } });
    fireEvent.click(screen.getByLabelText('Component Disabled'));
    expect(screen.getByRole('button', { name: 'Record 0' })).toHaveAttribute(
      'data-tone',
      'destructive',
    );
    expect(screen.getByRole('button', { name: 'Record 0' })).toHaveAttribute(
      'data-size',
      'compact',
    );
    expect(screen.getByRole('button', { name: 'Record 0' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Reset component Disabled' }));
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    fireEvent.click(screen.getByRole('button', { name: 'Record 0' }));
    expect(screen.getByRole('button', { name: 'Record 1' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Native record button/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset layer' }));
    expect(screen.getByRole('button', { name: 'Record 1' })).toHaveAttribute(
      'data-tone',
      'primary',
    );
    expect(screen.getByRole('button', { name: 'Record 1' })).toHaveAttribute('data-size', 'large');
  });
  it('edits an input label and disabled property without overwriting its live value', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Native input/ }));
    fireEvent.change(screen.getByLabelText('Component Label'), {
      target: { value: 'Export filename' },
    });
    expect(screen.getByRole('textbox', { name: 'Export filename' })).toHaveValue(
      'Application state',
    );
    fireEvent.click(screen.getByLabelText('Component Disabled'));
    expect(screen.getByRole('textbox', { name: 'Export filename' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Reset component Disabled' }));
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Export filename' }), {
      target: { value: 'New application value' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Native input/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset component properties' }));
    expect(screen.getByRole('textbox', { name: 'Output name' })).toHaveValue(
      'New application value',
    );
  });
  it('edits added control props, prunes incompatible props on swap, and nests additions inside a real Card', async () => {
    render(<Fixture />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit design' }));
    fireEvent.click(await screen.findByRole('treeitem', { name: /Authoring frame/ }));
    fireEvent.click(screen.getByRole('button', { name: '+ Button' }));
    fireEvent.change(await screen.findByLabelText('Component Tone'), {
      target: { value: 'destructive' },
    });
    fireEvent.change(screen.getByLabelText('Component Size'), { target: { value: 'large' } });
    expect(screen.getByRole('button', { name: 'New button' })).toHaveAttribute(
      'data-tone',
      'destructive',
    );
    fireEvent.change(screen.getByLabelText('Component type'), { target: { value: 'Badge' } });
    expect(document.querySelector('.studio-added-badge > .exo-badge')).toHaveAttribute(
      'data-tone',
      'neutral',
    );
    expect(screen.queryByLabelText('Component Size')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }));
    expect(screen.getByRole('button', { name: 'New button' })).toHaveAttribute(
      'data-size',
      'large',
    );
    fireEvent.click(screen.getByRole('treeitem', { name: /Authoring frame/ }));
    fireEvent.click(screen.getByRole('button', { name: '+ Card' }));
    fireEvent.change(await screen.findByLabelText('Component Title'), {
      target: { value: 'Review card' },
    });
    fireEvent.click(screen.getByRole('button', { name: '+ Text' }));
    expect(
      document.querySelectorAll('.studio-added-card > .exo-card .studio-added-text'),
    ).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Review card' })).toBeInTheDocument();
  });
  it('rejects a component descriptor that does not match the selected native instance', async () => {
    render(<Fixture />);
    const imported = createDocument('component-props');
    imported.overrides['native.button'] = { component: 'Badge', props: { tone: 'warning' } };
    fireEvent.click(screen.getByRole('button', { name: 'Export options' }));
    fireEvent.click(screen.getByRole('button', { name: 'Import' }));
    fireEvent.change(screen.getByLabelText('Experiment JSON'), {
      target: { value: JSON.stringify(imported) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply import' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Component descriptor does not match',
    );
    expect(screen.getByRole('button', { name: 'Record 0' })).toHaveAttribute(
      'data-tone',
      'primary',
    );
  });
});
