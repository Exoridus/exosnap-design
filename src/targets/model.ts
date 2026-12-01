import { parseDocument } from '../inspector/format';
import type { DesignDocument } from '../inspector/types';

/** Saving is a proposal. Approval belongs only to a separately reviewed snapshot. */
export function createTargetSnapshot(input: DesignDocument): DesignDocument {
  const document = parseDocument(JSON.stringify(input));
  return {
    ...document,
    target: {
      status: 'proposed',
      originName: document.name,
      intent: document.target?.intent ?? '',
      acceptanceCriteria: [...(document.target?.acceptanceCriteria ?? [])],
    },
  };
}

export function targetForEditing(input: DesignDocument): DesignDocument {
  const document = parseDocument(JSON.stringify(input));
  if (!document.target) return document;
  const { approvedBy: _approvedBy, ...metadata } = document.target;
  return { ...document, target: { ...metadata, status: 'proposed' } };
}
