import { BASELINE, LEGACY_BASELINE, parseDocument } from './format';
import type { DesignComposition, DesignDocument, DesignScene, EditableMetadata } from './types';
import { withComposition } from './composition';

/** Portable metadata comes from explicit registrations, never DOM positions. */
export function snapshotDocument(
  document: DesignDocument,
  metadata: Iterable<EditableMetadata>,
  scene?: DesignScene,
  composition?: DesignComposition,
): DesignDocument {
  const sources = { ...document.sources };
  for (const item of metadata) {
    sources[item.id] = {
      name: item.name,
      ...(item.source ? { source: item.source } : {}),
      ...(item.parentId ? { parentId: item.parentId } : {}),
      ...(item.component ? { component: item.component } : {}),
    };
  }
  return { ...withComposition(document, scene, composition), sources };
}

export function portableDocument(
  document: DesignDocument,
  metadata: Iterable<EditableMetadata>,
  scene?: DesignScene,
  composition?: DesignComposition,
): DesignDocument {
  return parseDocument(JSON.stringify(snapshotDocument(document, metadata, scene, composition)));
}

/** Saving a new snapshot must never replace a same-name document implicitly. */
export function uniqueDocumentName(name: string, usedNames: Iterable<string>): string {
  const used = new Set(usedNames);
  const base = name.trim().slice(0, 100);
  if (!used.has(base)) return base;
  let number = 2;
  while (true) {
    const suffix = ` (${number++})`;
    const candidate = `${base.slice(0, 100 - suffix.length)}${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
}

/** Legacy overrides are applied to new components only after explicit migration. */
export function migrateDocument(document: DesignDocument): DesignDocument {
  if (document.baseline === BASELINE) return document;
  if (document.baseline !== LEGACY_BASELINE) throw new Error('Unsupported source baseline.');
  return parseDocument(
    JSON.stringify({
      ...document,
      baseline: BASELINE,
      originBaseline: document.baseline,
      sources: {},
      ...(document.target ? { target: { status: 'proposed' } } : {}),
    }),
  );
}

export function canMoveAdded(
  document: DesignDocument,
  id: string,
  parentId: string,
  metadata: Iterable<EditableMetadata>,
) {
  const item = document.added.find((candidate) => candidate.id === id);
  const target = [...metadata].find((candidate) => candidate.id === parentId);
  if (!item || !target?.container || id === parentId || item.parentId === parentId) return false;
  const visited = new Set([id]);
  let next: string | undefined = parentId;
  while (next) {
    if (visited.has(next)) return false;
    visited.add(next);
    next = document.added.find((candidate) => candidate.id === next)?.parentId;
  }
  return true;
}

export function moveAdded(
  document: DesignDocument,
  id: string,
  parentId: string,
  metadata: Iterable<EditableMetadata>,
): DesignDocument {
  if (!canMoveAdded(document, id, parentId, metadata)) return document;
  const item = { ...document.overrides[id], style: { ...document.overrides[id]?.style } };
  // A new container owns its layout; do not retain stale free-layout coordinates.
  delete item.style.order;
  delete item.style.position;
  delete item.style.left;
  delete item.style.top;
  return {
    ...document,
    added: document.added.map((candidate) =>
      candidate.id === id ? { ...candidate, parentId } : candidate,
    ),
    overrides: { ...document.overrides, [id]: item },
  };
}

export function duplicateAdded(
  document: DesignDocument,
  id: string,
  makeId: () => string = () => `added-${crypto.randomUUID()}`,
): { document: DesignDocument; id: string } {
  const selected = document.added.find((item) => item.id === id);
  if (!selected) throw new Error('Only experiment additions can be duplicated.');
  const branch = new Set([id]);
  let size = -1;
  while (size !== branch.size) {
    size = branch.size;
    for (const item of document.added) if (branch.has(item.parentId)) branch.add(item.id);
  }
  if (document.added.length + branch.size > 100)
    throw new Error('The experiment supports up to 100 additions.');
  const ids = new Map([...branch].map((oldId) => [oldId, makeId()]));
  const overrides = { ...document.overrides };
  for (const oldId of branch) {
    if (document.overrides[oldId])
      overrides[ids.get(oldId)!] = structuredClone(document.overrides[oldId]);
  }
  return {
    id: ids.get(id)!,
    document: {
      ...document,
      overrides,
      added: [
        ...document.added,
        ...document.added
          .filter((item) => branch.has(item.id))
          .map((item) => ({
            ...item,
            id: ids.get(item.id)!,
            parentId: ids.get(item.parentId) ?? item.parentId,
          })),
      ],
    },
  };
}
