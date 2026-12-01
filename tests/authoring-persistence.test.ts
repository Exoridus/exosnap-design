import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument } from '../src/inspector/format';
import { listExperiments, saveExperiment } from '../src/inspector/persistence';
import { listTargets, saveTarget, setTargetStatus } from '../src/targets/persistence';

const storage = vi.hoisted(() => ({ data: new Map<string, unknown>(), fail: false }));
vi.mock('idb-keyval', () => ({
  get: vi.fn(async (key: string) => {
    if (storage.fail) throw new Error('Storage denied');
    return storage.data.get(key);
  }),
  set: vi.fn(async (key: string, value: unknown) => {
    if (storage.fail) throw new Error('Storage denied');
    storage.data.set(key, value);
  }),
  del: vi.fn(async (key: string) => {
    storage.data.delete(key);
  }),
  update: vi.fn(async (key: string, updater: (value: unknown) => unknown) => {
    if (storage.fail) throw new Error('Storage denied');
    storage.data.set(key, updater(storage.data.get(key)));
  }),
}));
beforeEach(() => {
  storage.data.clear();
  storage.fail = false;
});

describe('saved authoring records', () => {
  it('rejects corrupted wrapper metadata as well as invalid documents', async () => {
    const document = createDocument('test-story');
    const record = {
      id: `${document.storyId}:${document.name}`,
      name: document.name,
      storyId: document.storyId,
      savedAt: '2026-11-29T22:00:00.000Z',
      document,
    };
    storage.data.set('exosnap-design:v1:experiments', [
      null,
      { ...record, name: { unsafe: 'object' } },
      { ...record, savedAt: 'invalid' },
      record,
    ]);
    storage.data.set('exosnap-design:v1:targets', [
      null,
      { ...record, id: 'unrelated-record' },
      { ...record, document: { invalid: true } },
      record,
    ]);
    expect(await listExperiments()).toEqual([record]);
    expect(await listTargets()).toEqual([{ id: record.id, savedAt: record.savedAt, document }]);
  });
  it('propagates genuine storage failure and validates a document before attempting storage', async () => {
    storage.fail = true;
    const document = createDocument('test-story');
    await expect(saveExperiment(document)).rejects.toThrow('Storage denied');
    await expect(saveTarget(document)).rejects.toThrow('Storage denied');
    await expect(saveExperiment({ ...document, name: '' })).rejects.toThrow('Experiment name');
    await expect(saveTarget({ ...document, name: '  ' })).rejects.toThrow('Experiment name');
  });
  it('creates uniquely named proposed Targets without replacing an approved snapshot', async () => {
    const original = createDocument('test-story');
    original.name = 'Recorder layout';
    original.overrides.button = { text: 'Approved label' };
    await saveTarget(original);
    await setTargetStatus('test-story:Recorder layout', 'approved');
    const updated = structuredClone(original);
    updated.overrides.button.text = 'New proposal';
    await saveTarget(updated);
    const targets = await listTargets();
    expect(targets.map((target) => target.document.name)).toEqual([
      'Recorder layout',
      'Recorder layout (2)',
    ]);
    expect(targets[0].document).toMatchObject({
      target: { status: 'approved' },
      overrides: { button: { text: 'Approved label' } },
    });
    expect(targets[1].document).toMatchObject({
      target: { status: 'proposed' },
      overrides: { button: { text: 'New proposal' } },
    });
  });
  it('preserves unreadable stored records when saving other work', async () => {
    const unavailable = {
      id: 'future:valuable',
      savedAt: '2026-12-01T10:00:00.000Z',
      document: { ...createDocument('future'), version: 2, name: 'valuable' },
    };
    storage.data.set('exosnap-design:v1:targets', [unavailable]);
    storage.data.set('exosnap-design:v1:experiments', [unavailable]);
    await saveTarget(createDocument('test-story'));
    await saveExperiment(createDocument('test-story'));
    expect(storage.data.get('exosnap-design:v1:targets')).toEqual([
      unavailable,
      expect.objectContaining({ id: 'test-story:Untitled experiment' }),
    ]);
    expect(storage.data.get('exosnap-design:v1:experiments')).toEqual([
      unavailable,
      expect.objectContaining({ id: 'test-story:Untitled experiment' }),
    ]);
  });
  it('does not silently remove old Targets at the collection limit', async () => {
    const records = Array.from({ length: 50 }, (_, index) => {
      const document = { ...createDocument('test-story'), name: `Target ${index + 1}` };
      return {
        id: `${document.storyId}:${document.name}`,
        savedAt: '2026-12-01T10:00:00.000Z',
        document,
      };
    });
    storage.data.set('exosnap-design:v1:targets', records);
    await expect(saveTarget(createDocument('test-story'))).rejects.toThrow(/50|limit/i);
    expect(storage.data.get('exosnap-design:v1:targets')).toEqual(records);
  });
});
