import type { ComponentPropDescriptor, ComponentProps, EditableComponent } from './types';
const boolean = (name: string, label: string): ComponentPropDescriptor => ({
  name,
  label,
  kind: 'boolean',
  defaultValue: false,
});
const text = (name: string, label: string, nonEmpty = false): ComponentPropDescriptor => ({
  name,
  label,
  kind: 'string',
  defaultValue: '',
  nonEmpty,
});
const enumeration = (
  name: string,
  label: string,
  options: string[],
  defaultValue: string,
): ComponentPropDescriptor => ({ name, label, kind: 'enum', options, defaultValue });
const number = (
  name: string,
  label: string,
  defaultValue?: number,
  min = -1_000_000,
): ComponentPropDescriptor => ({ name, label, kind: 'number', defaultValue, min, max: 1_000_000 });
const disabled = boolean('disabled', 'Disabled');
const button: ComponentPropDescriptor[] = [
  enumeration('tone', 'Tone', ['neutral', 'primary', 'destructive'], 'neutral'),
  enumeration('size', 'Size', ['compact', 'normal', 'large'], 'normal'),
  disabled,
  boolean('quiet', 'Quiet'),
  boolean('pill', 'Pill'),
  enumeration(
    'state',
    'Visual state',
    ['default', 'hover', 'pressed', 'focused', 'loading'],
    'default',
  ),
];
/** Only these data properties can cross from a portable design document into React. */
export const COMPONENT_PROPS: Record<EditableComponent, readonly ComponentPropDescriptor[]> = {
  Button: button,
  IconButton: [text('label', 'Accessible label', true), ...button],
  Badge: [
    enumeration('tone', 'Tone', ['neutral', 'success', 'warning', 'error', 'accent'], 'neutral'),
    boolean('dot', 'Status dot'),
  ],
  Card: [text('title', 'Title'), text('subtitle', 'Subtitle')],
  Text: [],
  TextField: [
    text('label', 'Label'),
    text('placeholder', 'Placeholder'),
    disabled,
    enumeration(
      'type',
      'Input type',
      ['text', 'search', 'email', 'url', 'tel', 'password'],
      'text',
    ),
  ],
  NumberField: [
    text('label', 'Label'),
    text('suffix', 'Suffix'),
    disabled,
    number('min', 'Minimum'),
    number('max', 'Maximum'),
    number('step', 'Step', 1, 0.001),
  ],
  Select: [text('label', 'Label'), disabled],
  Switch: [text('label', 'Label'), disabled],
  Slider: [
    text('label', 'Label', true),
    disabled,
    number('min', 'Minimum', 0),
    number('max', 'Maximum', 100),
    number('step', 'Step', 1, 0.001),
  ],
};
export function isEditableComponent(value: unknown): value is EditableComponent {
  return typeof value === 'string' && Object.hasOwn(COMPONENT_PROPS, value);
}
export function componentDescriptors(component?: string): readonly ComponentPropDescriptor[] {
  return isEditableComponent(component) ? COMPONENT_PROPS[component] : [];
}
function validValue(descriptor: ComponentPropDescriptor, value: unknown) {
  if (descriptor.kind === 'boolean') return typeof value === 'boolean';
  if (descriptor.kind === 'enum')
    return typeof value === 'string' && descriptor.options?.includes(value);
  if (descriptor.kind === 'number')
    return (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= (descriptor.min ?? -1_000_000) &&
      value <= (descriptor.max ?? 1_000_000)
    );
  return (
    typeof value === 'string' &&
    value.length <= 200 &&
    (!descriptor.nonEmpty || value.trim().length > 0) &&
    !Array.from(value).some((character) => {
      const code = character.charCodeAt(0);
      return code < 32 && ![9, 10, 13].includes(code);
    })
  );
}
const legacy = [
  enumeration('variant', 'Legacy variant', ['neutral', 'primary', 'destructive'], 'neutral'),
  boolean('checked', 'Legacy checked'),
];
const legacyNames = new Set(['variant', 'size', 'disabled', 'label', 'checked']);
export function validateComponentProps(
  component: string | undefined,
  props: Record<string, unknown>,
): ComponentProps {
  if (component !== undefined && !isEditableComponent(component))
    throw new Error(`Unsupported component descriptor: ${component}.`);
  const descriptors =
    component === undefined
      ? [...Object.values(COMPONENT_PROPS).flat(), ...legacy]
      : [
          ...componentDescriptors(component),
          ...(component === 'Button' || component === 'IconButton' ? [legacy[0]] : []),
        ];
  for (const [name, value] of Object.entries(props)) {
    // The initial v1 schema stored these primitive fields without a component descriptor.
    // Preserve their JSON exactly; appliedComponentProps still filters their runtime values.
    if (
      component === undefined &&
      legacyNames.has(name) &&
      ['string', 'number', 'boolean'].includes(typeof value) &&
      String(value).length <= 200 &&
      (typeof value !== 'number' || Number.isFinite(value))
    )
      continue;
    const matches = descriptors.filter((descriptor) => descriptor.name === name);
    if (matches.length === 0 || !matches.some((descriptor) => validValue(descriptor, value)))
      throw new Error(`Unsupported or invalid ${component ?? 'component'} property: ${name}.`);
  }
  if (typeof props.min === 'number' && typeof props.max === 'number' && props.min > props.max)
    throw new Error('Component minimum cannot exceed its maximum.');
  return props as ComponentProps;
}
export function appliedComponentProps(
  component: string | undefined,
  props?: ComponentProps,
): ComponentProps {
  if (!isEditableComponent(component) || !props) return {};
  const normalized = { ...props };
  if (
    (component === 'Button' || component === 'IconButton') &&
    normalized.variant !== undefined &&
    normalized.tone === undefined
  )
    normalized.tone = normalized.variant;
  delete normalized.variant;
  const result: ComponentProps = {};
  for (const descriptor of componentDescriptors(component))
    if (
      Object.hasOwn(normalized, descriptor.name) &&
      validValue(descriptor, normalized[descriptor.name])
    )
      result[descriptor.name] = normalized[descriptor.name];
  return result;
}
export function baselineComponentProps(
  component: string | undefined,
  props: Record<string, unknown>,
): ComponentProps {
  const result: ComponentProps = {};
  for (const descriptor of componentDescriptors(component)) {
    const dynamicDefault =
      descriptor.name === 'size' &&
      (component === 'Button' || component === 'IconButton') &&
      props.tone === 'primary'
        ? 'large'
        : descriptor.defaultValue;
    const value = props[descriptor.name] ?? dynamicDefault;
    if (value !== undefined && validValue(descriptor, value))
      result[descriptor.name] = value as string | number | boolean;
  }
  return result;
}
