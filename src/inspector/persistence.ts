import { del, get, set, update } from 'idb-keyval';
import { parseDocument } from './format';
import { serializeDocument } from './serialize';
import type { DesignDocument } from './types';
const prefix = 'exosnap-design:v1:';
export interface SavedExperiment {
  id: string;
  name: string;
  storyId: string;
  savedAt: string;
  document: DesignDocument;
}

function experimentCopyName(preferred: string, suffix: string): string {
  const stem = preferred
    .trim()
    .slice(0, 100 - suffix.length)
    .replace(/[\uD800-\uDBFF]$/, '')
    .trimEnd();
  return `${stem}${suffix}`;
}

export function uniqueExperimentName(preferred: string, names: Iterable<string>): string {
  const occupied = new Set(Array.from(names, (name) => name.trim().toLowerCase()));
  for (let copy = 1; ; copy++) {
    const candidate = experimentCopyName(preferred, copy === 1 ? ' copy' : ` copy ${copy}`);
    if (!occupied.has(candidate.toLowerCase())) return candidate;
  }
}

export async function loadDraft(storyId: string): Promise<DesignDocument | undefined> {
  const data = await get<unknown>(`${prefix}draft:${storyId}`);
  if (data === undefined) return undefined;
  if (typeof data !== 'string') throw new Error('The saved draft has an unreadable format.');
  return parseDocument(data);
}

/** Recover original stored content even when the current document parser cannot open it. */
export async function readOriginalDraft(storyId: string): Promise<string> {
  const data = await get<unknown>(`${prefix}draft:${storyId}`);
  if (data === undefined) throw new Error('No saved draft is available to download.');
  if (typeof data === 'string') return data;
  try {
    const json = JSON.stringify(data, null, 2);
    if (json !== undefined) return json;
  } catch {
    // Keep the original value untouched when JSON cannot represent its contents.
  }
  throw new Error('The saved draft cannot be serialized as JSON. Its original data has been kept.');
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
function storedRecords(data: unknown): unknown[] {
  if (data === undefined) return [];
  if (!Array.isArray(data))
    throw new Error('Saved work has an unreadable format. The original data has been kept.');
  return data;
}

export function readStoredRecords<T>(
  data: unknown,
  parseRecord: (value: unknown) => T | undefined,
): T[] {
  return storedRecords(data).flatMap((value) => {
    const record = parseRecord(value);
    return record === undefined ? [] : [record];
  });
}

/** Transform readable records atomically; unrecognized originals remain recoverable.
 * Return new objects for changed records so untouched wrapper metadata is preserved.
 */
export async function updateStoredRecords<T>(
  key: string,
  parseRecord: (value: unknown) => T | undefined,
  transform: (records: T[]) => T[],
): Promise<T[]> {
  let result: T[] = [];
  await update<unknown>(key, (data) => {
    const originals = new Map<T, unknown>();
    const unreadable: unknown[] = [];
    for (const value of storedRecords(data)) {
      const record = parseRecord(value);
      if (record === undefined) unreadable.push(value);
      else originals.set(record, value);
    }
    result = transform([...originals.keys()]);
    return [
      ...unreadable,
      ...result.map((record) => (originals.has(record) ? originals.get(record) : record)),
    ];
  });
  return result;
}

function readExperiment(value: unknown): SavedExperiment | undefined {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
    const item = value as Record<string, unknown>;
    const document = parseDocument(JSON.stringify(item.document));
    if (
      item.id !== `${document.storyId}:${document.name}` ||
      item.name !== document.name ||
      item.storyId !== document.storyId ||
      typeof item.savedAt !== 'string' ||
      !Number.isFinite(Date.parse(item.savedAt))
    )
      return undefined;
    return {
      id: item.id as string,
      name: document.name,
      storyId: document.storyId,
      savedAt: item.savedAt,
      document,
    };
  } catch {
    return undefined;
  }
}

export async function listExperiments(): Promise<SavedExperiment[]> {
  return readStoredRecords(await get<unknown>(`${prefix}experiments`), readExperiment);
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
  return updateStoredRecords(`${prefix}experiments`, readExperiment, (all) => {
    if (all.length >= 50 && !all.some((item) => item.id === id))
      throw new Error(
        'The limit of 50 named experiments is reached. Use an existing name to replace that experiment; all saved work has been kept.',
      );
    return [...all.filter((item) => item.id !== id), saved];
  });
}

function isPreservedName(name: string, preferred: string): boolean {
  if (name === preferred) return true;
  const suffix = name.match(/ copy(?: ([1-9]\d*))?$/);
  return !!suffix && suffix[1] !== '1' && name === experimentCopyName(preferred, suffix[0]);
}

function storedExperimentNames(records: unknown[], storyId: string): string[] {
  const names: string[] = [];
  for (const value of records) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const item = value as Record<string, unknown>;
    const document =
      item.document && typeof item.document === 'object' && !Array.isArray(item.document)
        ? (item.document as Record<string, unknown>)
        : undefined;
    for (const name of [item.name, document?.name]) {
      if (typeof name === 'string') names.push(name);
    }
    if (typeof item.id === 'string') {
      for (const story of [item.storyId, document?.storyId, storyId]) {
        if (typeof story === 'string' && item.id.startsWith(`${story}:`))
          names.push(item.id.slice(story.length + 1));
      }
    }
  }
  return names;
}

/** Preserve a draft without replacing different work, even after another tab changes storage. */
export async function preserveExperiment(document: DesignDocument): Promise<SavedExperiment[]> {
  const validated = parseDocument(JSON.stringify(document));
  const signature = serializeDocument({ ...validated, sources: undefined }, 0);
  let result: SavedExperiment[] = [];
  await update<unknown>(`${prefix}experiments`, (data) => {
    const originals = storedRecords(data);
    const parsed = originals.map(readExperiment);
    const readable = parsed.flatMap((record) => (record ? [record] : []));
    const matchingIndex = parsed.findIndex(
      (record) =>
        record &&
        isPreservedName(record.name, validated.name) &&
        serializeDocument({ ...record.document, name: validated.name, sources: undefined }, 0) ===
          signature,
    );
    if (matchingIndex !== -1) {
      const existing = parsed[matchingIndex]!;
      const sources = { ...existing.document.sources };
      let enriched = false;
      for (const [id, source] of Object.entries(validated.sources ?? {})) {
        const previous = sources[id];
        if (!previous || Object.keys(source).some((key) => !Object.hasOwn(previous, key))) {
          sources[id] = { ...source, ...previous };
          enriched = true;
        }
      }
      if (!enriched) {
        result = readable;
        return originals;
      }
      const enrichedDocument = parseDocument(JSON.stringify({ ...existing.document, sources }));
      result = readable.map((record) =>
        record === existing ? { ...record, document: enrichedDocument } : record,
      );
      return originals.map((record, index) =>
        index === matchingIndex
          ? { ...(record as Record<string, unknown>), document: enrichedDocument }
          : record,
      );
    }
    if (readable.length >= 50)
      throw new Error(
        'The limit of 50 named experiments is reached. All saved work has been kept.',
      );
    const names = storedExperimentNames(originals, validated.storyId);
    const occupied = names.some(
      (name) => name.trim().toLowerCase() === validated.name.trim().toLowerCase(),
    );
    const name = occupied ? uniqueExperimentName(validated.name, names) : validated.name;
    const saved: SavedExperiment = {
      id: `${validated.storyId}:${name}`,
      name,
      storyId: validated.storyId,
      savedAt: new Date().toISOString(),
      document: { ...validated, name },
    };
    result = [...readable, saved];
    return [...originals, saved];
  });
  return result;
}
