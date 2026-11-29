import type { CSSProperties, ReactNode } from 'react';

export const DESIGN_FORMAT = 'exosnap.design-experiment' as const;
export const DESIGN_VERSION = 1 as const;
export type LayoutKind = 'flex' | 'grid' | 'flow' | 'free';
export interface EditableMetadata {
  id: string;
  name: string;
  source?: string;
  parentId?: string;
  layout?: LayoutKind;
  editableText?: boolean;
  container?: boolean;
  component?: string;
}
export interface ElementOverride {
  style?: CSSProperties;
  text?: string;
  hidden?: boolean;
  props?: Record<string, string | number | boolean>;
}
export interface AddedElement {
  id: string;
  parentId: string;
  component: 'Button' | 'Text' | 'Card' | 'Badge';
  text: string;
}
export interface DesignDocument {
  format: typeof DESIGN_FORMAT;
  version: typeof DESIGN_VERSION;
  componentVersion: '1';
  name: string;
  storyId: string;
  baseline: string;
  overrides: Record<string, ElementOverride>;
  tokens: Record<string, string>;
  added: AddedElement[];
  globals: {
    theme: 'dark' | 'light';
    accent: string;
    locale: 'de' | 'en';
    width: number;
    height: number;
  };
}
export interface EditableProps extends EditableMetadata {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  as?: 'div' | 'section' | 'article' | 'header' | 'footer' | 'span';
}
