import { describe, expect, it } from 'vitest';
import { createDocument, parseDocument } from '../src/inspector/format';
import { createTargetSnapshot, targetForEditing } from '../src/targets/model';
import type { DesignDocument } from '../src/inspector/types';
import { targetHandoff } from '../src/targets/handoff';

const source = (): DesignDocument => ({
  ...createDocument('windows-application--live'),
  name: 'Recorder spacing',
  composition: 'product' as const,
  scene: { surface: 'record', scenario: 'ready' },
  sources: {
    'recorder.record-button': {
      name: 'Record button',
      source: 'app/quick/ExoSnap/Quick/RecordPage.qml',
    },
  },
  overrides: { 'recorder.record-button': { text: 'Aufnahme starten', style: { padding: 16 } } },
});

describe('reviewable Target snapshots', () => {
  it('creates a deep independent proposed snapshot with its origin', () => {
    const lab = source();
    const target = createTargetSnapshot(lab);
    expect(target.target).toEqual({
      status: 'proposed',
      originName: 'Recorder spacing',
      intent: '',
      acceptanceCriteria: [],
    });
    lab.overrides['recorder.record-button'].text = 'Later change';
    expect(target.overrides['recorder.record-button'].text).toBe('Aufnahme starten');
    expect(parseDocument(JSON.stringify(target))).toEqual(target);
  });
  it('does not transfer approval to a new snapshot or editable Lab copy', () => {
    const approved = createTargetSnapshot(source());
    approved.target = { ...approved.target!, status: 'approved', approvedBy: 'Maintainer' };
    for (const copy of [createTargetSnapshot(approved), targetForEditing(approved)]) {
      expect(copy.target?.status).toBe('proposed');
      expect(copy.target?.approvedBy).toBeUndefined();
    }
    expect(approved.target?.status).toBe('approved');
  });
  it.each([
    { status: 'automatic' },
    { status: 'approved', approvedBy: '' },
    { acceptanceCriteria: [42] },
    { approvedBy: 'Pretend approval' },
  ])('rejects invalid review metadata before replacing a live document: %j', (invalid) => {
    const document = createTargetSnapshot(source());
    expect(() =>
      parseDocument(JSON.stringify({ ...document, target: { ...document.target, ...invalid } })),
    ).toThrow(/target|approv|acceptance/i);
  });
  it('keeps older valid documents compatible without inventing approval', () => {
    const old = source();
    expect(parseDocument(JSON.stringify(old))).toEqual(old);
    expect(targetForEditing(old).target).toBeUndefined();
  });
  it('exports a deterministic handoff with source links, exact overrides and honest unmapped entries', () => {
    const target = createTargetSnapshot(source());
    target.target!.intent = 'Make the recording action easier to scan.';
    target.target!.acceptanceCriteria = ['Long German label wraps without clipping.'];
    target.overrides.unmapped = { style: { gap: 'var(--exo-space-md)' } };
    const text = targetHandoff(target);
    expect(text).toContain(target.baseline);
    expect(text).toContain(
      `https://github.com/Exoridus/exosnap/blob/${target.baseline}/app/quick/ExoSnap/Quick/RecordPage.qml`,
    );
    expect(text).toContain('Proposed');
    expect(text).toContain('Aufnahme starten');
    expect(text).toContain('var(--exo-space-md)');
    expect(text).toContain('Unknown native mapping');
    expect(text).toContain('Long German label wraps without clipping.');
    expect(text).toContain('screenshot.png');
    expect(targetHandoff(target)).toBe(text);
  });
});
