import type { CSSProperties, ReactNode } from 'react';

export const DESIGN_FORMAT = 'exosnap.design-experiment' as const;
export const DESIGN_VERSION = 1 as const;
export type LayoutKind = 'flex' | 'grid' | 'flow' | 'free';
export type EditableComponent =
  | 'Button'
  | 'IconButton'
  | 'Badge'
  | 'Card'
  | 'Text'
  | 'TextField'
  | 'NumberField'
  | 'Select'
  | 'Switch'
  | 'Slider';
export type ComponentProps = Record<string, string | number | boolean>;
export interface ComponentPropDescriptor {
  name: string;
  label: string;
  kind: 'boolean' | 'string' | 'number' | 'enum';
  options?: readonly string[];
  min?: number;
  max?: number;
  nonEmpty?: boolean;
  defaultValue?: string | number | boolean;
}
export interface EditableMetadata {
  id: string;
  name: string;
  source?: string;
  parentId?: string;
  layout?: LayoutKind;
  editableText?: boolean;
  textContent?: string;
  container?: boolean;
  component?: string;
  propDescriptors?: readonly ComponentPropDescriptor[];
  componentProps?: ComponentProps;
}
export interface ElementOverride {
  style?: CSSProperties;
  styleTarget?: 'frame' | 'component';
  text?: string;
  hidden?: boolean;
  props?: ComponentProps;
  component?: EditableComponent;
}
export interface AddedElement {
  id: string;
  parentId: string;
  component: 'Button' | 'Text' | 'Card' | 'Badge';
  text: string;
}
export interface DesignScene {
  surface: string;
  scenario: string;
}
export type DesignComposition = 'product' | 'workshop' | 'custom';
export interface DocumentRestoreOptions {
  /** Appearance-only undo keeps the current simulation; explicit restores reset it. */
  resetRuntime?: boolean;
}
export interface DesignSource {
  name: string;
  source?: string;
  parentId?: string;
  component?: string;
}
export type WorkspaceMode = 'current' | 'lab' | 'targets';
export interface TargetMetadata {
  status: 'proposed' | 'approved';
  originName: string;
  intent: string;
  acceptanceCriteria: string[];
  /** Local maintainer declaration; never inferred from a save or import. */
  approvedBy?: string;
}
export interface DesignDocument {
  format: typeof DESIGN_FORMAT;
  version: typeof DESIGN_VERSION;
  componentVersion: '1';
  name: string;
  storyId: string;
  baseline: string;
  /** Development evidence is separate from the accepted component baseline. */
  development?: {
    version: '0.12';
    sourceCommit: string;
  };
  /** Explicit origin retained only after the author chooses baseline migration. */
  originBaseline?: string;
  composition?: DesignComposition;
  scene?: DesignScene;
  sources?: Record<string, DesignSource>;
  target?: TargetMetadata;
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
