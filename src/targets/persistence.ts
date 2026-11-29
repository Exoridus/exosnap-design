import { get, set } from 'idb-keyval';
import { parseDocument } from '../inspector/format';
import type { DesignDocument } from '../inspector/types';

const key = 'exosnap-design:v1:targets';
export interface SavedTarget {
  id: string;
  savedAt: string;
  document: DesignDocument;
}
export async function listTargets(): Promise<SavedTarget[]> {
  const values = await get<unknown>(key);
  if (!Array.isArray(values)) return [];
  return values.slice(-50).flatMap((value) => {
    try {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
      const document = parseDocument(JSON.stringify(value.document));
      if (
        value.id !== `${document.storyId}:${document.name}` ||
        typeof value.savedAt !== 'string' ||
        !Number.isFinite(Date.parse(value.savedAt))
      )
        return [];
      return [
        {
          id: value.id,
          savedAt: value.savedAt,
          document,
        },
      ];
    } catch {
      return [];
    }
  });
}
export async function saveTarget(document: DesignDocument): Promise<SavedTarget[]> {
  const validated = parseDocument(JSON.stringify(document));
  const all = await listTargets();
  const id = `${validated.storyId}:${validated.name}`;
  const next = [
    ...all.filter((item) => item.id !== id),
    { id, savedAt: new Date().toISOString(), document: validated },
  ].slice(-50);
  await set(key, next);
  return next;
}
export async function deleteTarget(id: string): Promise<SavedTarget[]> {
  const next = (await listTargets()).filter((item) => item.id !== id);
  await set(key, next);
  return next;
}
