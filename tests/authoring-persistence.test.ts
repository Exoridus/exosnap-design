import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument } from '../src/inspector/format';
import { listExperiments, saveExperiment } from '../src/inspector/persistence';
import { listTargets, saveTarget } from '../src/targets/persistence';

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
});
