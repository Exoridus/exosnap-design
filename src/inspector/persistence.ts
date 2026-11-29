import { get, set } from 'idb-keyval';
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
export async function saveDraft(document: DesignDocument) {
  await set(
    `${prefix}draft:${document.storyId}`,
    JSON.stringify(parseDocument(JSON.stringify(document))),
  );
}
export async function listExperiments(): Promise<SavedExperiment[]> {
  const data = await get<unknown>(`${prefix}experiments`);
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    try {
      return [
        { ...item, document: parseDocument(JSON.stringify(item.document)) } as SavedExperiment,
      ];
    } catch {
      return [];
    }
  });
}
export async function saveExperiment(document: DesignDocument): Promise<SavedExperiment[]> {
  const all = await listExperiments();
  const id = `${document.storyId}:${document.name}`;
  const saved = {
    id,
    name: document.name,
    storyId: document.storyId,
    savedAt: new Date().toISOString(),
    document: parseDocument(JSON.stringify(document)),
  };
  const result = [...all.filter((item) => item.id !== id), saved].slice(-50);
  await set(`${prefix}experiments`, result);
  return result;
}
