import { createElement, useContext, useEffect, useRef } from 'react';
import { ParentContext, useDesign } from './context';
import type { AddedElement, EditableProps } from './types';

function Added({ item }: { item: AddedElement }) {
  const design = useDesign();
  const text = design?.document.overrides[item.id]?.text ?? item.text;
  return (
    <Editable
      id={item.id}
      name={`${item.component} · ${item.text.slice(0, 24)}`}
      component={item.component}
      source="Added in design experiment"
      parentId={item.parentId}
      container={item.component === 'Card'}
      layout={item.component === 'Card' ? 'flex' : undefined}
      className={`studio-added studio-added-${item.component.toLowerCase()}`}
    >
      {item.component === 'Button' ? (
        <button type="button" className="studio-added-button">
          {text}
        </button>
      ) : item.component === 'Badge' ? (
        <span className="studio-added-badge">{text}</span>
      ) : (
        text
      )}
    </Editable>
  );
}
/** Stable metadata stays with the semantic instance, never a DOM position. */
export function Editable({
  id,
  name,
  source,
  parentId: explicitParent,
  layout,
  editableText,
  container,
  component,
  children,
  as = 'div',
  className,
  style,
}: EditableProps) {
  const design = useDesign();
  const inheritedParent = useContext(ParentContext);
  const parentId = explicitParent ?? inheritedParent;
  const element = useRef<HTMLElement | null>(null);
  const simpleText = typeof children === 'string' || typeof children === 'number';
  const canEditText = editableText ?? simpleText;
  const register = design?.register;
  useEffect(() => {
    if (!element.current || !register) return;
    return register(
      {
        id,
        name,
        source,
        parentId,
        layout,
        container,
        component,
        editableText: canEditText && simpleText,
      },
      element.current,
    );
  }, [id, name, source, parentId, layout, container, component, canEditText, simpleText, register]);
  const override = design?.document.overrides[id];
  const applied = { ...style, ...override?.style };
  const parent = parentId ? design?.registry.get(parentId) : undefined;
  if (parent?.layout !== 'free' && applied.position === 'absolute') {
    delete applied.position;
    delete applied.left;
    delete applied.top;
  }
  if (override?.hidden) applied.display = 'none';
  const added = container
    ? (design?.document.added.filter((item) => item.parentId === id) ?? [])
    : [];
  const content =
    canEditText && simpleText && override?.text !== undefined ? override.text : children;
  return createElement(
    as,
    {
      ref: (node: HTMLElement | null) => {
        element.current = node;
      },
      className,
      style: applied,
      'data-editable-id': id,
      'data-editable-name': name,
    },
    <ParentContext.Provider value={id}>
      {content}
      {added.map((item) => (
        <Added item={item} key={item.id} />
      ))}
    </ParentContext.Provider>,
  );
}
