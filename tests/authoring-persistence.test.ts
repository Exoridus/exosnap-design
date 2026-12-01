import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument, LEGACY_BASELINE } from '../src/inspector/format';
import {
  discardDraft,
  listExperiments,
  loadDraft,
  readOriginalDraft,
  saveDraft,
  saveExperiment,
} from '../src/inspector/persistence';
import { listTargets, saveTarget } from '../src/targets/persistence';

const storage = vi.hoisted(() => ({
  data: new Map<string, unknown>(),
  fail: false,
  failCommit: false,
  writes: Promise.resolve(),
}));
vi.mock('idb-keyval', () => ({
  get: vi.fn(async (key: string) => {
    if (storage.fail) throw new Error('Storage denied');
    return storage.data.get(key);
  }),
  set: vi.fn(async (key: string, value: unknown) => {
    if (storage.fail || storage.failCommit) throw new Error('Storage denied');
    storage.data.set(key, structuredClone(value));
  }),
  update: vi.fn((key: string, transform: (value: unknown) => unknown) => {
    // IndexedDB serializes readwrite transactions. Keep that boundary real to the
    // production contract while making overlapping get/set writes reproducible.
    const write = storage.writes.then(() => {
      if (storage.fail) throw new Error('Storage denied');
      const next = transform(structuredClone(storage.data.get(key)));
      if (storage.failCommit) throw new Error('Storage denied');
      storage.data.set(key, structuredClone(next));
    });
    storage.writes = write.catch(() => {});
    return write;
  }),
  del: vi.fn(async (key: string) => {
    if (storage.fail) throw new Error('Storage denied');
    storage.data.delete(key);
  }),
}));
beforeEach(() => {
  storage.data.clear();
  storage.fail = false;
  storage.failCommit = false;
  storage.writes = Promise.resolve();
});

const experimentsKey = 'exosnap-design:v1:experiments';
const draftKey = 'exosnap-design:v1:draft:test-story';

function savedExperiment(name: string) {
  const document = { ...createDocument('test-story'), name };
  return {
    id: `test-story:${name}`,
    name,
    storyId: 'test-story',
    savedAt: '2026-11-29T22:00:00.000Z',
    document,
  };
}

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

  it('retains both named experiments when independent saves overlap', async () => {
    await Promise.all([
      saveExperiment(savedExperiment('First').document),
      saveExperiment(savedExperiment('Second').document),
    ]);

    expect((await listExperiments()).map((record) => record.name)).toEqual(['First', 'Second']);
  });

  it('preserves unreadable originals and untouched wrapper metadata when saving another experiment', async () => {
    const readable = { ...savedExperiment('Earlier'), note: 'Retain existing local metadata' };
    const unsupported = {
      ...savedExperiment('Future design'),
      document: { ...savedExperiment('Future design').document, version: 2 },
    };
    const corrupt = { ...savedExperiment('Damaged'), savedAt: 'invalid' };
    storage.data.set(experimentsKey, [readable, unsupported, corrupt]);

    await saveExperiment(savedExperiment('New design').document);

    expect(storage.data.get(experimentsKey)).toEqual(
      expect.arrayContaining([readable, unsupported, corrupt]),
    );
    expect((await listExperiments()).map((record) => record.name)).toEqual([
      'Earlier',
      'New design',
    ]);
  });

  it('keeps an unreadable original even when a new readable experiment uses the same name', async () => {
    const unsupported = {
      ...savedExperiment('Design'),
      document: { ...savedExperiment('Design').document, version: 2 },
    };
    storage.data.set(experimentsKey, [unsupported]);

    await saveExperiment(savedExperiment('Design').document);

    expect(storage.data.get(experimentsKey)).toEqual(
      expect.arrayContaining([
        unsupported,
        expect.objectContaining({ document: expect.objectContaining({ version: 1 }) }),
      ]),
    );
  });

  it('does not hide readable experiments behind a tail of unreadable records', async () => {
    const readable = savedExperiment('Earlier');
    storage.data.set(experimentsKey, [readable, ...Array.from({ length: 50 }, () => null)]);

    expect(await listExperiments()).toEqual([readable]);
  });

  it('rejects adding a 51st named experiment without evicting any saved work', async () => {
    const existing = Array.from({ length: 50 }, (_, index) => savedExperiment(`Design ${index}`));
    storage.data.set(experimentsKey, existing);

    await expect(saveExperiment(savedExperiment('Another design').document)).rejects.toThrow(
      /50|limit/i,
    );
    expect(storage.data.get(experimentsKey)).toEqual(existing);

    const updated = {
      ...savedExperiment('Design 0').document,
      overrides: { 'record.button': { text: 'Updated retained design' } },
    };
    await saveExperiment(updated);
    const records = await listExperiments();
    expect(records).toHaveLength(50);
    expect(records.find((record) => record.name === 'Design 0')?.document).toEqual(updated);
    expect(records.find((record) => record.name === 'Design 49')).toEqual(existing[49]);
  });

  it('keeps every already stored readable experiment even if a previous client exceeded the limit', async () => {
    const existing = Array.from({ length: 51 }, (_, index) => savedExperiment(`Design ${index}`));
    storage.data.set(experimentsKey, existing);

    expect(await listExperiments()).toHaveLength(51);
    await saveExperiment(savedExperiment('Design 0').document);
    expect(await listExperiments()).toHaveLength(51);
  });

  it.each([null, 'unrecognized collection', { records: [] }])(
    'reports an unreadable collection and preserves its original value: %j',
    async (original) => {
      storage.data.set(experimentsKey, original);

      await expect(listExperiments()).rejects.toThrow(/unreadable|read|format/i);
      await expect(saveExperiment(savedExperiment('New design').document)).rejects.toThrow(
        /unreadable|read|format/i,
      );
      expect(storage.data.get(experimentsKey)).toEqual(original);
    },
  );

  it('retains the last committed experiments after a failed write and allows a later retry', async () => {
    const original = savedExperiment('Earlier');
    storage.data.set(experimentsKey, [original]);
    storage.failCommit = true;

    await expect(saveExperiment(savedExperiment('New design').document)).rejects.toThrow(
      'Storage denied',
    );
    expect(storage.data.get(experimentsKey)).toEqual([original]);

    storage.failCommit = false;
    await saveExperiment(savedExperiment('New design').document);
    expect((await listExperiments()).map((record) => record.name)).toEqual([
      'Earlier',
      'New design',
    ]);
  });
});

describe('saved Lab drafts', () => {
  it.each([
    ' {\n  "format": "exosnap.design-experiment",\n  "version": 99,\n  "name": "Entwurf 🙂"\n}\n',
    '{ unfinished JSON\n',
    '',
  ])('exports an unsupported original string without changing any bytes: %j', async (original) => {
    storage.data.set(draftKey, original);

    expect(await readOriginalDraft('test-story')).toBe(original);
    expect(storage.data.get(draftKey)).toBe(original);
  });

  it.each([
    { original: { format: 'future-design', version: 99, notes: ['Keep this data'] } },
    { original: [1, { unknownField: true }] },
    { original: null },
    { original: false },
    { original: 0 },
  ])(
    'exports an unrecognized non-string record as JSON without replacing it: $original',
    async ({ original }) => {
      storage.data.set(draftKey, original);

      expect(JSON.parse(await readOriginalDraft('test-story'))).toEqual(original);
      expect(storage.data.get(draftKey)).toBe(original);
    },
  );

  it('reports a missing original draft without manufacturing an empty document', async () => {
    await expect(readOriginalDraft('test-story')).rejects.toThrow(
      /no saved draft|not found|missing/i,
    );
    expect(storage.data.has(draftKey)).toBe(false);
  });

  it('preserves originals that cannot be represented as JSON and explains the export failure', async () => {
    const circular: Record<string, unknown> = { name: 'Circular original' };
    circular.self = circular;
    for (const original of [circular, 123n]) {
      storage.data.set(draftKey, original);

      await expect(readOriginalDraft('test-story')).rejects.toThrow(/cannot.*JSON|serializ/i);
      expect(storage.data.get(draftKey)).toBe(original);
    }
  });

  it('propagates original-draft storage access failures without deleting its bytes', async () => {
    const original = 'unrecognized but recoverable';
    storage.data.set(draftKey, original);
    storage.fail = true;

    await expect(readOriginalDraft('test-story')).rejects.toThrow('Storage denied');
    expect(storage.data.get(draftKey)).toBe(original);
  });

  it.each(['', null, false, 0, { format: 'unrecognized' }])(
    'reports an unreadable draft rather than treating it as absent: %j',
    async (original) => {
      storage.data.set(draftKey, original);

      await expect(loadDraft('test-story')).rejects.toThrow();
      expect(storage.data.get(draftKey)).toEqual(original);
    },
  );

  it('loads legacy design state without migrating or rewriting its original bytes', async () => {
    const original = JSON.stringify(
      {
        ...savedExperiment('Earlier baseline').document,
        baseline: LEGACY_BASELINE,
        overrides: { 'record.button': { props: { variant: 'primary', checked: true } } },
      },
      null,
      2,
    );
    storage.data.set(draftKey, original);

    expect(await loadDraft('test-story')).toMatchObject({
      baseline: LEGACY_BASELINE,
      overrides: { 'record.button': { props: { variant: 'primary', checked: true } } },
    });
    expect(storage.data.get(draftKey)).toBe(original);
  });

  it('retains the last committed draft after validation or storage failure', async () => {
    const original = JSON.stringify(savedExperiment('Earlier').document);
    storage.data.set(draftKey, original);

    await expect(saveDraft({ ...createDocument('test-story'), name: '' })).rejects.toThrow(
      'Experiment name',
    );
    expect(storage.data.get(draftKey)).toBe(original);

    storage.failCommit = true;
    await expect(saveDraft(savedExperiment('New design').document)).rejects.toThrow(
      'Storage denied',
    );
    expect(storage.data.get(draftKey)).toBe(original);
  });

  it('saves an imported document under the workspace identity and discards only that draft', async () => {
    const imported = savedExperiment('Imported document').document;
    await saveDraft(imported, 'another-workspace');
    await saveDraft(savedExperiment('Original workspace').document);

    expect(await loadDraft('another-workspace')).toEqual(imported);
    await discardDraft('another-workspace');
    expect(await loadDraft('another-workspace')).toBeUndefined();
    expect((await loadDraft('test-story'))?.name).toBe('Original workspace');
  });
});
