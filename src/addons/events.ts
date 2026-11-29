import type { EditableMetadata } from '../inspector/types';
export const INSPECTOR_STATE = 'exosnap/inspector/state';
export const INSPECTOR_ACTION = 'exosnap/inspector/action';
export interface InspectorState {
  enabled: boolean;
  selected: string | null;
  storyId: string;
  layers: EditableMetadata[];
  changes: number;
}
export type InspectorAction =
  | { type: 'select'; id: string }
  | { type: 'edit'; enabled: boolean }
  | { type: 'undo' | 'redo' | 'request' };
