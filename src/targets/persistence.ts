import { get, update } from 'idb-keyval';
import { parseDocument } from '../inspector/format';
import { uniqueDocumentName } from '../inspector/document';
import type { DesignDocument, TargetStatus } from '../inspector/types';

const key = 'exosnap-design:v1:targets';
export interface SavedTarget {
  id: string;
  savedAt: string;
  document: DesignDocument;
}
function targetsFrom(values: unknown): SavedTarget[] {
  if (!Array.isArray(values)) return [];
  return values.flatMap((value) => {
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
function storedRecords(data: unknown): unknown[] {
  if (data !== undefined && !Array.isArray(data))
    throw new Error('Saved Targets could not be read. Existing data was kept.');
  return data ?? [];
}
export async function listTargets(): Promise<SavedTarget[]> {
  return targetsFrom(await get<unknown>(key));
}
export async function saveTarget(document: DesignDocument): Promise<SavedTarget[]> {
  const validated = parseDocument(JSON.stringify(document));
  let result: SavedTarget[] = [];
  await update<unknown>(key, (data) => {
    const records = storedRecords(data);
    if (records.length >= 50)
      throw new Error(
        'The 50-Target limit has been reached. Remove a Target before saving another.',
      );
    const prefix = `${validated.storyId}:`;
    const usedNames = records.flatMap((record) => {
      const id = (record as { id?: unknown } | null)?.id;
      return typeof id === 'string' && id.startsWith(prefix) ? [id.slice(prefix.length)] : [];
    });
    const snapshot: DesignDocument = {
      ...validated,
      name: uniqueDocumentName(validated.name, usedNames),
      target: { status: 'proposed' },
    };
    const next = [
      ...records,
      {
        id: `${snapshot.storyId}:${snapshot.name}`,
        savedAt: new Date().toISOString(),
        document: snapshot,
      },
    ];
    result = targetsFrom(next);
    return next;
  });
  return result;
}
export async function setTargetStatus(id: string, status: TargetStatus): Promise<SavedTarget[]> {
  if (status !== 'proposed' && status !== 'approved')
    throw new Error('Unsupported Target review status.');
  let result: SavedTarget[] = [];
  await update<unknown>(key, (data) => {
    const records = storedRecords(data);
    const target = targetsFrom(records).find((item) => item.id === id);
    if (!target) throw new Error('This saved Target is unavailable.');
    const next = records.map((record) =>
      targetsFrom([record])[0]?.id === id
        ? { ...target, document: { ...target.document, target: { status } } }
        : record,
    );
    result = targetsFrom(next);
    return next;
  });
  return result;
}
export async function deleteTarget(id: string): Promise<SavedTarget[]> {
  let result: SavedTarget[] = [];
  await update<unknown>(key, (data) => {
    const next = storedRecords(data).filter((record) => targetsFrom([record])[0]?.id !== id);
    result = targetsFrom(next);
    return next;
  });
  return result;
}
