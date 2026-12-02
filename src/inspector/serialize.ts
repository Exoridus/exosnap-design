import type { DesignDocument } from './types';

function orderedValue(value: unknown, path: string[]): unknown {
  if (Array.isArray(value)) return value.map((item) => orderedValue(item, path));
  if (value === null || typeof value !== 'object') return value;
  const entries = Object.entries(value);
  // Shorthand/longhand declarations and duplicate token aliases have last-write semantics.
  const cssDeclarations = path.length === 3 && path[0] === 'overrides' && path[2] === 'style';
  const duplicateTokens =
    path.length === 1 &&
    path[0] === 'tokens' &&
    new Set(entries.map(([key]) => key.replace(/^--exo-/, ''))).size !== entries.length;
  if (!cssDeclarations && !duplicateTokens)
    entries.sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  return Object.fromEntries(
    entries.map(([key, item]) => [key, orderedValue(item, [...path, key])]),
  );
}

/** Stable diffs for a validated design, retaining order wherever it affects rendering. */
export function serializeDocument(document: DesignDocument, space = 2): string {
  return JSON.stringify(orderedValue(document, []), null, space);
}
