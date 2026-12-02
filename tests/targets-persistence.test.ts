import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument } from '../src/inspector/format';
import { listTargets, saveTarget, approveTarget, deleteTarget } from '../src/targets/persistence';
const storage = vi.hoisted(() => ({ value: undefined as unknown, queue: Promise.resolve() }));
vi.mock('idb-keyval', () => ({
  get: vi.fn(async () => structuredClone(storage.value)),
  set: vi.fn(async (_key: string, value: unknown) => {
    storage.value = structuredClone(value);
  }),
  update: vi.fn((_key: string, transform: (value: unknown) => unknown) => {
    const next = storage.queue.then(() => {
      storage.value = structuredClone(transform(structuredClone(storage.value)));
    });
    storage.queue = next.catch(() => {});
    return next;
  }),
}));
beforeEach(() => {
  storage.value = undefined;
  storage.queue = Promise.resolve();
});
const draft = () => ({
  ...createDocument('recorder'),
  name: 'Spacing',
  overrides: { 'record.button': { text: 'Start' } },
});
describe('immutable saved Targets', () => {
  it('creates a new uniquely named proposed snapshot without overwriting an approved target', async () => {
    const first = (await saveTarget(draft()))[0];
    const approved = (await approveTarget(first.id, 'Dima'))[0];
    const later = draft();
    later.overrides['record.button'].text = 'Changed';
    const all = await saveTarget(later);
    expect(all).toHaveLength(2);
    expect(all[0]).toEqual(approved);
    expect(all[1].document.name).toBe('Spacing (2)');
    expect(all[1].document.target?.status).toBe('proposed');
    expect(all[1].document.target?.originName).toBe('Spacing');
    expect(all[0].document.overrides['record.button'].text).toBe('Start');
  });
  it('keeps simultaneous saves and unreadable existing records while deleting only the selected target', async () => {
    const future = { id: 'future', document: { version: 99 } };
    storage.value = [future];
    await Promise.all([saveTarget(draft()), saveTarget(draft())]);
    const all = await listTargets();
    expect(all).toHaveLength(2);
    expect(new Set(all.map((item) => item.id)).size).toBe(2);
    await deleteTarget(all[0].id);
    expect(storage.value).toEqual(expect.arrayContaining([future]));
    expect(await listTargets()).toHaveLength(1);
  });
  it('requires an explicit maintainer name and never alters the saved design during approval', async () => {
    const initial = (await saveTarget(draft()))[0];
    await expect(approveTarget(initial.id, ' ')).rejects.toThrow(/name/i);
    const approved = (await approveTarget(initial.id, 'Dima'))[0];
    expect(approved.document.target).toMatchObject({ status: 'approved', approvedBy: 'Dima' });
    expect(approved.document.overrides).toEqual(initial.document.overrides);
    expect(approved.document.globals).toEqual(initial.document.globals);
  });
  it('refuses to evict older Targets when the saved collection is full', async () => {
    const all = [];
    for (let i = 0; i < 50; i++) {
      const document = { ...draft(), name: `Saved ${i}` };
      all.push({ id: `recorder:Saved ${i}`, savedAt: '2026-12-01', document });
    }
    storage.value = all;
    await expect(saveTarget(draft())).rejects.toThrow(/50|limit/i);
    expect(storage.value).toEqual(all);
  });
});
