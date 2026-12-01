import { del, get, set, update } from 'idb-keyval';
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
  const data = await readDraft(storyId);
  if (data === undefined) return undefined;
  if (typeof data !== 'string') throw new Error('The saved draft is not a JSON document.');
  return parseDocument(data);
}
/** Recovery reads the original value without parsing, rewriting or deleting it. */
export async function readDraft(storyId: string): Promise<unknown> {
  return get<unknown>(`${prefix}draft:${storyId}`);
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
  return experimentsFrom(data);
}
function experimentsFrom(data: unknown): SavedExperiment[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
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
  const id = `${validated.storyId}:${validated.name}`;
  const saved = {
    id,
    name: validated.name,
    storyId: validated.storyId,
    savedAt: new Date().toISOString(),
    document: validated,
  };
  let result: SavedExperiment[] = [];
  await update<unknown>(`${prefix}experiments`, (data) => {
    if (data !== undefined && !Array.isArray(data))
      throw new Error('Saved experiments could not be read. Existing data was kept.');
    const records: unknown[] = data ?? [];
    const matching = experimentsFrom(records).some((item) => item.id === id);
    const retained = records.filter((item) => !matching || experimentsFrom([item])[0]?.id !== id);
    if (retained.length >= 50)
      throw new Error('The 50-experiment limit has been reached. Existing experiments were kept.');
    if (!matching && retained.some((item) => (item as { id?: unknown } | null)?.id === id))
      throw new Error('An unreadable experiment already uses this name. Choose another name.');
    const next = [...retained, saved];
    result = experimentsFrom(next);
    return next;
  });
  return result;
}
