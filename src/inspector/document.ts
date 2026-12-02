import { BASELINE, LEGACY_BASELINE, parseDocument } from './format';
import type {
  DesignComposition,
  DesignDocument,
  DesignScene,
  DesignSource,
  EditableMetadata,
} from './types';
import { withComposition } from './composition';

/** Portable metadata comes from explicit registrations, never DOM positions. */
export function snapshotDocument(
  document: DesignDocument,
  metadata: Iterable<EditableMetadata>,
  scene?: DesignScene,
  composition?: DesignComposition,
): DesignDocument {
  const known = new Map<string, DesignSource>(Object.entries(document.sources ?? {}));
  const required = new Set([
    ...Object.keys(document.overrides),
    ...document.added.flatMap((item) => [item.id, item.parentId]),
  ]);
  for (const item of metadata) {
    required.add(item.id);
    known.set(item.id, {
      name: item.name,
      ...(item.source ? { source: item.source } : {}),
      ...(item.parentId ? { parentId: item.parentId } : {}),
      ...(item.component ? { component: item.component } : {}),
    });
  }
  const sources = new Map<string, DesignSource>();
  // Set iteration visits newly added ancestors once, including cyclic imported metadata.
  // Historical navigation mappings must not consume the portable document's source limit.
  for (const id of required) {
    const source = known.get(id);
    if (!source) continue;
    sources.set(id, source);
    if (source.parentId) required.add(source.parentId);
  }
  return {
    ...withComposition(document, scene, composition),
    sources: Object.fromEntries(sources),
  };
}

export function portableDocument(
  document: DesignDocument,
  metadata: Iterable<EditableMetadata>,
  scene?: DesignScene,
  composition?: DesignComposition,
): DesignDocument {
  return parseDocument(JSON.stringify(snapshotDocument(document, metadata, scene, composition)));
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
