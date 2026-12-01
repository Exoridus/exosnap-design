import { get } from 'idb-keyval';
import { parseDocument } from '../inspector/format';
import { readStoredRecords, updateStoredRecords } from '../inspector/persistence';
import type { DesignDocument } from '../inspector/types';
import { createTargetSnapshot } from './model';

const key = 'exosnap-design:v1:targets';
export interface SavedTarget {
  id: string;
  savedAt: string;
  document: DesignDocument;
}
function readTarget(value: unknown): SavedTarget | undefined {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
    const item = value as Record<string, unknown>;
    const document = parseDocument(JSON.stringify(item.document));
    if (
      item.id !== `${document.storyId}:${document.name}` ||
      typeof item.savedAt !== 'string' ||
      !Number.isFinite(Date.parse(item.savedAt))
    )
      return undefined;
    return { id: item.id as string, savedAt: item.savedAt, document };
  } catch {
    return undefined;
  }
}
export async function listTargets(): Promise<SavedTarget[]> {
  return readStoredRecords(await get<unknown>(key), readTarget);
}
export async function saveTarget(document: DesignDocument): Promise<SavedTarget[]> {
  const snapshot = createTargetSnapshot(document);
  return updateStoredRecords(key, readTarget, (all) => {
    if (all.length >= 50)
      throw new Error(
        'The limit of 50 saved Targets is reached. Export and remove an older Target first; all snapshots have been kept.',
      );
    const names = new Set(all.map((item) => item.document.name.trim().toLowerCase()));
    let name = snapshot.name.trim();
    for (let revision = 2; names.has(name.toLowerCase()); revision++) {
      const suffix = ` (${revision})`;
      name = `${snapshot.name
        .trim()
        .slice(0, 100 - suffix.length)
        .replace(/[\uD800-\uDBFF]$/, '')
        .trimEnd()}${suffix}`;
    }
    const next = { ...snapshot, name };
    return [
      ...all,
      { id: `${next.storyId}:${next.name}`, savedAt: new Date().toISOString(), document: next },
    ];
  });
}
export async function approveTarget(id: string, approvedBy: string): Promise<SavedTarget[]> {
  const name = approvedBy.trim();
  if (!name || name.length > 100)
    throw new Error('Enter the maintainer name (1–100 characters) to record approval.');
  return updateStoredRecords(key, readTarget, (all) => {
    if (!all.some((item) => item.id === id))
      throw new Error('The selected Target is no longer available. Reopen a saved Target.');
    return all.map((item) => {
      if (item.id !== id) return item;
      const metadata = item.document.target ?? createTargetSnapshot(item.document).target!;
      const document = parseDocument(
        JSON.stringify({
          ...item.document,
          target: { ...metadata, status: 'approved', approvedBy: name },
        }),
      );
      return { ...item, document };
    });
  });
}
export async function deleteTarget(id: string): Promise<SavedTarget[]> {
  return updateStoredRecords(key, readTarget, (all) => all.filter((item) => item.id !== id));
}
