import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument, LEGACY_BASELINE } from '../src/inspector/format';
import {
  discardDraft,
  listExperiments,
  loadDraft,
  preserveExperiment,
  readOriginalDraft,
  saveDraft,
  saveExperiment,
} from '../src/inspector/persistence';
import { listTargets, saveTarget } from '../src/targets/persistence';

const storage = vi.hoisted(() => ({
  data: new Map<string, unknown>(),
  fail: false,
  failReads: false,
  failCommit: false,
  writes: Promise.resolve(),
}));
vi.mock('idb-keyval', () => ({
  get: vi.fn(async (key: string) => {
    if (storage.fail || storage.failReads) throw new Error('Storage denied');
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
  storage.failReads = false;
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

describe('automatic draft preservation', () => {
  it('preserves both versions after the experiment listing failed to load', async () => {
    const original = savedExperiment('Design');
    storage.data.set(experimentsKey, [original]);
    storage.failReads = true;
    await expect(listExperiments()).rejects.toThrow('Storage denied');
    const unsaved = {
      ...original.document,
      overrides: { 'record.button': { text: 'Work from the current tab' } },
    };

    const records = await preserveExperiment(unsaved);

    expect(records.map((record) => record.name)).toEqual(['Design', 'Design copy']);
    expect(storage.data.get(experimentsKey)).toEqual([
      original,
      expect.objectContaining({
        document: { ...unsaved, name: 'Design copy' },
      }),
    ]);
  });

  it('checks the actual saved content after another tab replaces a previously equal experiment', async () => {
    const original = savedExperiment('Design');
    storage.data.set(experimentsKey, [original]);
    const [cached] = await listExperiments();
    const replacement = {
      ...original.document,
      overrides: { 'record.button': { text: 'Saved by another tab' } },
    };
    await saveExperiment(replacement);

    await preserveExperiment(cached.document);

    expect((await listExperiments()).map((record) => record.document)).toEqual([
      replacement,
      { ...cached.document, name: 'Design copy' },
    ]);
  });

  it('chooses a free copy name after another tab creates the copy absent from an earlier listing', async () => {
    const original = savedExperiment('Design');
    storage.data.set(experimentsKey, [original]);
    await listExperiments();
    const otherCopy = {
      ...savedExperiment('Design copy'),
      document: {
        ...savedExperiment('Design copy').document,
        overrides: { 'record.button': { text: 'Other tab copy' } },
      },
    };
    storage.data.set(experimentsKey, [original, otherCopy]);
    const unsaved = {
      ...original.document,
      overrides: { 'record.button': { text: 'Current tab copy' } },
    };

    await preserveExperiment(unsaved);

    expect(storage.data.get(experimentsKey)).toEqual([
      original,
      otherCopy,
      expect.objectContaining({ document: { ...unsaved, name: 'Design copy 2' } }),
    ]);
  });

  it('retains both different documents when automatic preservation runs concurrently', async () => {
    const document = savedExperiment('Design').document;
    const first = { ...document, overrides: { 'record.button': { text: 'First tab' } } };
    const second = { ...document, overrides: { 'record.button': { text: 'Second tab' } } };

    await Promise.all([preserveExperiment(first), preserveExperiment(second)]);

    expect((await listExperiments()).map((record) => record.document)).toEqual([
      first,
      { ...second, name: 'Design copy' },
    ]);
  });

  it('reuses one copy when identical preservation requests overlap', async () => {
    const original = savedExperiment('Design');
    storage.data.set(experimentsKey, [original]);
    const unsaved = {
      ...original.document,
      overrides: { 'record.button': { text: 'The same unsaved work' } },
    };

    await Promise.all([preserveExperiment(unsaved), preserveExperiment(unsaved)]);

    expect((await listExperiments()).map((record) => record.document)).toEqual([
      original.document,
      { ...unsaved, name: 'Design copy' },
    ]);
  });

  it('reuses a saved copy with a long truncated name without changing its wrapper or timestamp', async () => {
    const name = 'x'.repeat(100);
    const document = { ...savedExperiment(name).document, tokens: { accent: '#aabbcc' } };
    const copyName = 'x'.repeat(93) + ' copy 2';
    const copy = {
      ...savedExperiment(copyName),
      document: { ...document, name: copyName },
      note: 'Metadata from another client',
    };
    storage.data.set(experimentsKey, [copy]);

    const records = await preserveExperiment(document);

    expect(records).toHaveLength(1);
    expect(records[0].name).toBe(copyName);
    expect(storage.data.get(experimentsKey)).toEqual([copy]);
  });

  it('keeps an unrelated experiment name distinct even when its authored content matches', async () => {
    const unrelated = savedExperiment('A different experiment');
    storage.data.set(experimentsKey, [unrelated]);

    await preserveExperiment(savedExperiment('Design').document);

    expect((await listExperiments()).map((record) => record.name)).toEqual([
      'A different experiment',
      'Design',
    ]);
  });

  it('enriches an equivalent saved copy with missing offscreen mappings while keeping its original metadata', async () => {
    const original = {
      ...savedExperiment('Design copy'),
      note: { owner: 'Existing local metadata' },
      document: {
        ...savedExperiment('Design copy').document,
        overrides: { 'record.button': { text: 'Authored work' } },
        sources: {
          'record.button': { name: 'Original label', component: 'Button' },
          'editor.root': {
            name: 'Previously visited editor',
            source: 'app/quick/ExoSnap/Quick/EditPage.qml',
          },
        },
      },
    };
    const incoming = {
      ...original.document,
      name: 'Design',
      sources: {
        'record.button': {
          name: 'Mounted label',
          source: 'app/quick/ExoSnap/Quick/Button.qml',
          parentId: 'record.root',
        },
        'record.root': {
          name: 'Recorder',
          source: 'app/quick/ExoSnap/Quick/RecordPage.qml',
        },
      },
    };
    storage.data.set(experimentsKey, [original]);

    const records = await preserveExperiment(incoming);

    const expected = {
      ...original,
      document: {
        ...original.document,
        sources: {
          ...original.document.sources,
          'record.button': {
            ...incoming.sources['record.button'],
            ...original.document.sources['record.button'],
          },
          'record.root': incoming.sources['record.root'],
        },
      },
    };
    expect(storage.data.get(experimentsKey)).toEqual([expected]);
    expect(records).toEqual([
      expect.objectContaining({ savedAt: original.savedAt, document: expected.document }),
    ]);
  });

  it('does not equate designs whose CSS declaration order changes their appearance', async () => {
    const original = {
      ...savedExperiment('Design'),
      document: {
        ...savedExperiment('Design').document,
        overrides: { 'record.button': { style: { padding: 10, paddingLeft: 20 } } },
      },
    };
    const incoming = {
      ...original.document,
      overrides: { 'record.button': { style: { paddingLeft: 20, padding: 10 } } },
    };
    storage.data.set(experimentsKey, [original]);

    await preserveExperiment(incoming);

    expect((await listExperiments()).map((record) => record.document)).toEqual([
      original.document,
      { ...incoming, name: 'Design copy' },
    ]);
  });

  it('keeps different native baselines separate during automatic preservation', async () => {
    const original = savedExperiment('Design');
    const legacy = { ...original.document, baseline: LEGACY_BASELINE };
    storage.data.set(experimentsKey, [original]);

    await preserveExperiment(legacy);

    expect((await listExperiments()).map((record) => record.document)).toEqual([
      original.document,
      { ...legacy, name: 'Design copy' },
    ]);
  });

  it('reserves names found in unreadable originals and preserves every raw value', async () => {
    const original = savedExperiment('Design');
    const unsupported = {
      ...savedExperiment('Design copy'),
      document: { ...savedExperiment('Design copy').document, version: 99 },
    };
    const unreadableWrapper = {
      document: { ...savedExperiment('DESIGN COPY 2 ').document, version: 99 },
      metadata: 'Keep this original exactly',
    };
    const unreadableDocument = { id: 'test-story:Design copy 3', storyId: 'test-story' };
    const originals = [original, unsupported, unreadableWrapper, unreadableDocument, null];
    storage.data.set(experimentsKey, originals);
    const unsaved = {
      ...original.document,
      overrides: { 'record.button': { text: 'New work' } },
    };

    const records = await preserveExperiment(unsaved);

    expect(records.map((record) => record.name)).toEqual(['Design', 'Design copy 4']);
    expect(storage.data.get(experimentsKey)).toEqual([
      ...originals,
      expect.objectContaining({ document: { ...unsaved, name: 'Design copy 4' } }),
    ]);
  });

  it('rejects preservation at capacity without overwriting an existing name but permits exact reuse', async () => {
    const existing = Array.from({ length: 50 }, (_, index) => savedExperiment(`Design ${index}`));
    storage.data.set(experimentsKey, existing);
    const unsaved = {
      ...existing[0].document,
      overrides: { 'record.button': { text: 'Unsaved change must not replace Design 0' } },
    };

    await expect(preserveExperiment(unsaved)).rejects.toThrow(/50|limit/i);
    expect(storage.data.get(experimentsKey)).toEqual(existing);
    expect(await preserveExperiment(existing[0].document)).toHaveLength(50);
    expect(storage.data.get(experimentsKey)).toEqual(existing);
  });

  it('admits only one of two concurrent new copies when one collection slot remains', async () => {
    const existing = Array.from({ length: 49 }, (_, index) => savedExperiment(`Design ${index}`));
    storage.data.set(experimentsKey, existing);
    const results = await Promise.allSettled([
      preserveExperiment(savedExperiment('First incoming').document),
      preserveExperiment(savedExperiment('Second incoming').document),
    ]);

    expect(results.map((result) => result.status)).toEqual(['fulfilled', 'rejected']);
    expect(storage.data.get(experimentsKey)).toEqual([
      ...existing,
      expect.objectContaining({ name: 'First incoming' }),
    ]);
  });

  it('keeps the original collection unchanged when validation or the transaction commit fails', async () => {
    const original = savedExperiment('Design');
    storage.data.set(experimentsKey, [original]);
    await expect(preserveExperiment({ ...original.document, name: '' })).rejects.toThrow(
      'Experiment name',
    );
    storage.failCommit = true;
    await expect(preserveExperiment(original.document)).rejects.toThrow('Storage denied');
    expect(storage.data.get(experimentsKey)).toEqual([original]);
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
