import { del, get, set } from 'idb-keyval';
import { parseDocument } from './format';
import type { DesignDocument } from './types';
const prefix = 'exosnap-design:v1:';
export interface SavedExperiment {
  id: string;
  name: string;
  storyId: string;
  savedAt: string;
  document: DesignDocument;
}
export async function loadDraft(storyId: string): Promise<DesignDocument | undefined> {
  const data = await get<string>(`${prefix}draft:${storyId}`);
  return data ? parseDocument(data) : undefined;
}
export async function saveDraft(document: DesignDocument, workspaceStoryId = document.storyId) {
  await set(
    `${prefix}draft:${workspaceStoryId}`,
    JSON.stringify(parseDocument(JSON.stringify(document))),
  );
}
export async function discardDraft(storyId: string) {
  await del(`${prefix}draft:${storyId}`);
}
export async function listExperiments(): Promise<SavedExperiment[]> {
  const data = await get<unknown>(`${prefix}experiments`);
  if (!Array.isArray(data)) return [];
  return data.slice(-50).flatMap((item) => {
    try {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
      const document = parseDocument(JSON.stringify(item.document));
      if (
        item.id !== `${document.storyId}:${document.name}` ||
        item.name !== document.name ||
        item.storyId !== document.storyId ||
        typeof item.savedAt !== 'string' ||
        !Number.isFinite(Date.parse(item.savedAt))
      )
        return [];
      return [
        {
          id: item.id,
          name: document.name,
          storyId: document.storyId,
          savedAt: item.savedAt,
          document,
        },
      ];
    } catch {
      return [];
    }
  });
}
export async function saveExperiment(document: DesignDocument): Promise<SavedExperiment[]> {
  const validated = parseDocument(JSON.stringify(document));
  const all = await listExperiments();
  const id = `${validated.storyId}:${validated.name}`;
  const saved = {
    id,
    name: validated.name,
    storyId: validated.storyId,
    savedAt: new Date().toISOString(),
    document: validated,
  };
  const result = [...all.filter((item) => item.id !== id), saved].slice(-50);
  await set(`${prefix}experiments`, result);
  return result;
}
