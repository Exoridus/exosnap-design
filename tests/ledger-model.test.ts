import { describe, expect, it } from 'vitest';
import {
  createLedgerSession,
  ledgerRows,
  ledgerSessionReducer,
  ledgerLogs,
} from '../src/mocks/ledger';

describe('bounded synthetic session ledger', () => {
  it('keeps first-seen order and stable IDs while a condition settles', () => {
    const state = createLedgerSession('diagnostics-ledger');
    expect(state.entries.map((entry) => entry.entryId)).toEqual([
      'rec.audio.degraded',
      'rec.gpu.contention',
    ]);
    const expanded = ledgerSessionReducer(state, {
      type: 'expand',
      entryId: 'rec.audio.degraded',
      expanded: true,
    });
    const next = ledgerSessionReducer(expanded, { type: 'settle', entryId: 'rec.audio.degraded' });
    expect(next.entries.map((entry) => entry.entryId)).toEqual(
      state.entries.map((entry) => entry.entryId),
    );
    expect(next.entries[0]).toMatchObject({ active: false, count: 1 });
    expect(next.entries[1]).toBe(state.entries[1]);
    expect(next.expanded['rec.audio.degraded']).toBe(true);
    expect(ledgerRows(next, 'en')[0].lastSeenText).toBe('0 s ago');
    expect(ledgerSessionReducer(next, { type: 'settle', entryId: 'missing' })).toBe(next);
  });

  it('freezes all entries on Stop and presents budgeted severity before unbudgeted history', () => {
    const state = createLedgerSession('diagnostics-ledger');
    const next = ledgerSessionReducer(state, { type: 'stop' });
    expect(next.phase).toBe('stopped');
    expect(next.entries).toHaveLength(2);
    expect(next.entries.every((entry) => !entry.active)).toBe(true);
    const rows = ledgerRows(next, 'en');
    expect(rows.map((row) => row.entryId)).toEqual(['rec.gpu.contention', 'rec.audio.degraded']);
    expect(rows[0].expanded).toBe(true);
    expect(rows[1].expanded).toBe(false);
    for (const row of rows) {
      expect(row.fixId).toBe('');
      expect(row.compensation).toBe('');
      expect(row.lastSeenText).toMatch(/^12:00:/);
    }
    expect(ledgerSessionReducer(next, { type: 'stop' })).toBe(next);
    expect(ledgerSessionReducer(next, { type: 'settle', entryId: 'rec.audio.degraded' })).toBe(
      next,
    );
  });

  it('uses native IDs and action payloads with explicitly synthetic evidence', () => {
    const state = createLedgerSession('diagnostics-ledger');
    const rows = ledgerRows(state, 'de');
    expect(rows[0]).toMatchObject({
      entryId: 'rec.audio.degraded',
      fixId: 'fix.audio.check_devices',
      fixLabel: 'Audiogeräte prüfen',
      occurrences: [
        {
          startMs: 3000,
          endMs: 12500,
          text: '00:03',
          worstText: '1 audio source degraded to silence',
        },
      ],
    });
    expect(rows[0].logExcerpt).toContain('[fixture]');
    expect(ledgerLogs(state).map((row) => row.entryId)).toEqual(
      state.entries.map((row) => row.entryId),
    );
    expect(createLedgerSession('diagnostics-healthy').entries).toEqual([]);
  });
});
