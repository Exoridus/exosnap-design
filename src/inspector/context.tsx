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

function targetElement(target: EventTarget | null): Element | null {
  return target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
}

/** Workspace review controls do not dismiss popovers in their application canvas. */
export function isWorkspaceControl(
  target: EventTarget | null,
  applicationElement: Element | null,
): boolean {
  const element = targetElement(target);
  const canvas = applicationElement?.closest('.studio-canvas');
  const workspace = canvas?.closest('.studio-editor');
  return !!(
    element &&
    workspace?.contains(element) &&
    (!canvas?.contains(element) || element.closest('[data-capture-exclude], .studio-selection-box'))
  );
}

/** Open workspace UI owns Escape; a focused closed disclosure still leaves it to the app. */
export function workspaceOwnsEscape(
  target: EventTarget | null,
  applicationElement: Element | null,
): boolean {
  if (!isWorkspaceControl(target, applicationElement)) return false;
  const element = targetElement(target)!;
  return !!(
    element.closest('.studio-import, .studio-modal-backdrop') ||
    element
      .closest('.studio-toolbar-popover')
      ?.querySelector(':scope > button[aria-expanded="true"]')
  );
}
