import { createContext, useContext } from 'react';
import type { DesignDocument, EditableMetadata, ElementOverride } from './types';
export interface RegisteredElement extends EditableMetadata {
  element: HTMLElement;
}
export interface DesignContextValue {
  document: DesignDocument;
  enabled: boolean;
  selected: string | null;
  registry: Map<string, RegisteredElement>;
  register: (metadata: EditableMetadata, element: HTMLElement) => () => void;
  select: (id: string | null) => void;
  change: (update: (document: DesignDocument) => DesignDocument) => void;
  patch: (id: string, override: ElementOverride) => void;
}
export const DesignContext = createContext<DesignContextValue | null>(null);
export const ParentContext = createContext<string | undefined>(undefined);
export function useDesign() {
  return useContext(DesignContext);
}
