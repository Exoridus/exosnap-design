import {
  cloneElement,
  createElement,
  isValidElement,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { Badge, Button, Card } from '../components';
import { ParentContext, useDesign } from './context';
import {
  appliedComponentProps,
  baselineComponentProps,
  componentDescriptors,
  isEditableComponent,
  validateComponentProps,
} from './componentProps';
import type { AddedElement, ComponentProps, EditableProps } from './types';
import { hasComponentStyleTarget, splitComponentStyles } from './componentStyles';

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
        <Button tone="primary">{text}</Button>
      ) : item.component === 'Badge' ? (
        <Badge>{text}</Badge>
      ) : item.component === 'Card' ? (
        <Card>{text}</Card>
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
  const child =
    isEditableComponent(component) && isValidElement<Record<string, unknown>>(children)
      ? children
      : undefined;
  const simpleText = typeof children === 'string' || typeof children === 'number';
  const childText = child?.props.children;
  const simpleChildText = typeof childText === 'string' || typeof childText === 'number';
  const canEditText =
    (editableText ?? (simpleText || simpleChildText)) && (simpleText || simpleChildText);
  const textContent = canEditText ? String(simpleText ? children : childText) : undefined;
  const descriptors = child ? componentDescriptors(component) : undefined;
  const baseJSON = JSON.stringify(child ? baselineComponentProps(component, child.props) : {});
  const baseProps = useMemo(() => JSON.parse(baseJSON) as ComponentProps, [baseJSON]);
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
        editableText: canEditText,
        textContent,
        propDescriptors: descriptors,
        componentProps: baseProps,
      },
      element.current,
    );
  }, [
    id,
    name,
    source,
    parentId,
    layout,
    container,
    component,
    canEditText,
    textContent,
    descriptors,
    baseProps,
    register,
  ]);
  const override = design?.document.overrides[id];
  const styles = splitComponentStyles(
    override?.style,
    !!child && hasComponentStyleTarget(component) && override?.styleTarget === 'component',
  );
  const applied = { ...style, ...styles.frame };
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
  const addedContent = added.map((item) => <Added item={item} key={item.id} />);
  let content: ReactNode =
    canEditText && simpleText && override?.text !== undefined ? override.text : children;
  if (child) {
    let props =
      !override?.component || override.component === component
        ? appliedComponentProps(component, override?.props)
        : {};
    try {
      validateComponentProps(component, { ...baseProps, ...props });
    } catch {
      props = {};
    }
    const text =
      canEditText && simpleChildText && override?.text !== undefined
        ? override.text
        : (childText as ReactNode);
    // Keep the original element, controlled values, refs and application event handlers.
    content = cloneElement(
      child,
      {
        ...props,
        ...(Object.keys(styles.component).length
          ? {
              style: { ...(child.props.style as object | undefined), ...styles.component },
            }
          : {}),
      },
      container && component === 'Card' ? (
        <>
          {text}
          {addedContent}
        </>
      ) : (
        text
      ),
    );
  }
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
      {!(child && component === 'Card') && addedContent}
    </ParentContext.Provider>,
  );
}
