import { parseDocument } from './format';
import { serializeDocument } from './serialize';
import type { DesignDocument } from './types';

const recoveryKey = (workspaceStoryId: string) => `exosnap-design:v1:recovery:${workspaceStoryId}`;

export function writeDraftRecovery(
  document: DesignDocument,
  workspaceStoryId = document.storyId,
): void {
  const validated = parseDocument(JSON.stringify(document));
  // A newer client may understand an existing recovery that this one cannot read.
  // Keep those original bytes until the author explicitly discards them.
  readDraftRecovery(workspaceStoryId);
  localStorage.setItem(recoveryKey(workspaceStoryId), serializeDocument(validated, 0));
}

export function readDraftRecovery(workspaceStoryId: string): DesignDocument | undefined {
  const stored = localStorage.getItem(recoveryKey(workspaceStoryId));
  return stored === null ? undefined : parseDocument(stored);
}

export function clearDraftRecovery(workspaceStoryId: string, expected?: DesignDocument): void {
  if (expected !== undefined) {
    const stored = readDraftRecovery(workspaceStoryId);
    if (stored === undefined) return;
    const validated = parseDocument(JSON.stringify(expected));
    if (serializeDocument(stored, 0) !== serializeDocument(validated, 0)) return;
  }
  localStorage.removeItem(recoveryKey(workspaceStoryId));
}
