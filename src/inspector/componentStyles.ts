import type { CSSProperties } from 'react';
import type { ElementOverride } from './types';

/** Stable semantic targets, also used by source-oriented CSS exports. */
export const COMPONENT_STYLE_SELECTORS: Record<string, string> = {
  Button: '> .exo-button',
  IconButton: '> .exo-button',
  Card: '> .exo-card',
  Badge: '> .exo-badge',
  TextField: '> .exo-field > input',
  NumberField: '> .exo-number-field > div > input',
  Select: '> .exo-select > .exo-select-wrap > select',
  Switch: '> .exo-switch-row > .exo-switch',
  Slider: '> .exo-slider > input',
};
export function hasComponentStyleTarget(component?: string) {
  return component !== undefined && Object.hasOwn(COMPONENT_STYLE_SELECTORS, component);
}
export function isFrameProperty(key: string) {
  return /^(margin|position$|left$|top$|right$|bottom$|order$|alignSelf$|justifySelf$|gridColumn$|gridRow$|flexGrow$|flexShrink$|flexBasis$)/.test(
    key,
  );
}
export function defaultStyleTarget(override?: ElementOverride): 'frame' | 'component' {
  // Earlier v1 documents styled the wrapper. Never reinterpret them silently.
  return override?.styleTarget ?? (override?.style ? 'frame' : 'component');
}
export function splitComponentStyles(style: CSSProperties = {}, componentTarget = false) {
  const frame: CSSProperties = {},
    component: CSSProperties = {};
  for (const [key, value] of Object.entries(style)) {
    const target = !componentTarget || isFrameProperty(key) ? frame : component;
    Object.assign(target, { [key]: value });
    // Percentage sizing needs a defined responsive frame, not shrink-to-fit nesting.
    if (
      componentTarget &&
      ['width', 'height'].includes(key) &&
      typeof value === 'string' &&
      value.endsWith('%')
    ) {
      Object.assign(frame, { [key]: value });
      Object.assign(component, { [key]: '100%' });
    }
  }
  return { frame, component };
}
