import type { LedgerCardProps, LedgerOccurrence } from '../components/LedgerCard';
import type { Locale } from '../tokens/theme';

/** Native identities, synthetic measurements. This is not a diagnostic engine. */
export interface LedgerFixtureEntry {
  entryId: 'rec.audio.degraded' | 'rec.gpu.contention';
  active: boolean;
  count: number;
  firstSeenMs: number;
  lastSeenMs: number;
  totalActiveMs: number;
  worst: number | null;
  budget: number | null;
  occurrences: LedgerOccurrence[];
}
export interface LedgerSessionState {
  phase: 'current' | 'stopped';
  nowMs: number;
  entries: LedgerFixtureEntry[];
  expanded: Record<string, boolean>;
}
export type LedgerSessionAction =
  | { type: 'expand'; entryId: string; expanded: boolean }
  | { type: 'settle'; entryId: string }
  | { type: 'stop' }
  | { type: 'reset'; scenario: string };

const currentLedgerScenarios = new Set([
  'diagnostics-ledger',
  'diagnostics-degraded',
  'diagnostics-degraded-expanded',
  'diagnostics-live-degraded-collapsed',
  'diagnostics-live-degraded-expanded',
]);
const stoppedLedgerScenarios = new Set([
  'diagnostics-ledger-stopped',
  'diagnostics-after-stop',
  'diagnostics-live-after-stop-collapsed',
  'diagnostics-live-after-stop-expanded',
]);
export const isLedgerScenario = (scenario: string) =>
  currentLedgerScenarios.has(scenario) || stoppedLedgerScenarios.has(scenario);

function displayOrder(state: LedgerSessionState) {
  if (state.phase === 'current') return state.entries;
  // Native last-session evidence sorts worst/budget descending. Stable ties
  // retain first-seen order and measurements without a budget come last.
  const ratio = (entry: LedgerFixtureEntry) =>
    entry.worst !== null && entry.budget !== null && entry.budget > 0
      ? entry.worst / entry.budget
      : -Infinity;
  return [...state.entries].sort((a, b) => {
    const aRatio = ratio(a),
      bRatio = ratio(b);
    return aRatio === bRatio ? 0 : aRatio > bRatio ? -1 : 1;
  });
}

export function createLedgerSession(scenario: string): LedgerSessionState {
  const state: LedgerSessionState = {
    phase: 'current',
    nowMs: 12500,
    entries: [],
    expanded: {},
  };
  if (!isLedgerScenario(scenario)) return state;
  state.entries = [
    {
      entryId: 'rec.audio.degraded',
      active: true,
      count: 1,
      firstSeenMs: 3000,
      lastSeenMs: 12500,
      totalActiveMs: 9500,
      worst: null,
      budget: null,
      occurrences: [
        {
          startMs: 3000,
          endMs: 12500,
          text: '00:03',
          worstText: '1 audio source degraded to silence',
        },
      ],
    },
    {
      entryId: 'rec.gpu.contention',
      active: false,
      count: 2,
      firstSeenMs: 4089,
      lastSeenMs: 8004,
      totalActiveMs: 1500,
      worst: 18.4,
      budget: 16.67,
      occurrences: [
        { startMs: 4089, endMs: 4589, text: '00:04.089', worstText: '18.4 ms' },
        { startMs: 8004, endMs: 9004, text: '00:08.004', worstText: '17.2 ms' },
      ],
    },
  ];
  state.expanded = { 'rec.audio.degraded': true, 'rec.gpu.contention': false };
  return stoppedLedgerScenarios.has(scenario)
    ? ledgerSessionReducer(state, { type: 'stop' })
    : state;
}

export function ledgerSessionReducer(
  state: LedgerSessionState,
  action: LedgerSessionAction,
): LedgerSessionState {
  if (action.type === 'reset') return createLedgerSession(action.scenario);
  if (action.type === 'expand') {
    if (
      !state.entries.some((entry) => entry.entryId === action.entryId) ||
      state.expanded[action.entryId] === action.expanded
    )
      return state;
    return { ...state, expanded: { ...state.expanded, [action.entryId]: action.expanded } };
  }
  if (state.phase === 'stopped') return state;
  if (action.type === 'settle') {
    if (!state.entries.some((entry) => entry.entryId === action.entryId && entry.active))
      return state;
    return {
      ...state,
      entries: state.entries.map((entry) =>
        entry.entryId === action.entryId && entry.active
          ? { ...entry, active: false, lastSeenMs: state.nowMs }
          : entry,
      ),
    };
  }
  if (action.type === 'stop') {
    const next: LedgerSessionState = {
      ...state,
      phase: 'stopped',
      entries: state.entries.map((entry) =>
        entry.active ? { ...entry, active: false, lastSeenMs: state.nowMs } : entry,
      ),
    };
    const ordered = displayOrder(next);
    return {
      ...next,
      expanded: Object.fromEntries(ordered.map((entry, index) => [entry.entryId, index === 0])),
    };
  }
  return state;
}

const clock = (ms: number) => `12:00:${String(Math.floor(ms / 1000)).padStart(2, '0')}`;
const duration = (ms: number) => `${Math.round(ms / 100) / 10} s`;

export function ledgerRows(state: LedgerSessionState, locale: Locale): LedgerCardProps[] {
  const text = (de: string, en: string) => (locale === 'de' ? de : en);
  return displayOrder(state).map((entry) => {
    const audio = entry.entryId === 'rec.audio.degraded';
    return {
      entryId: entry.entryId,
      title: audio
        ? text(
            'Audiogerät verloren: Aufnahme läuft weiter',
            'Audio device lost — recording continues',
          )
        : text(
            'Recorder-GPU-Arbeit überschritt das Frame-Budget',
            'Recorder GPU work exceeded its frame budget',
          ),
      summary: audio
        ? text(
            'Eine Audioquelle ist stumm, weil das Capture-Gerät ausgefallen ist. Die Aufnahme läuft weiter.',
            'An audio source is silent because the capture device dropped out. The recording keeps running.',
          )
        : text(
            'Die GPU benötigt länger als das Frame-Budget für die Recorder-Arbeit, obwohl die CPU-Submissions des Recorders gering bleiben.',
            'The GPU finishes the recorder’s frame work later than the frame budget while the recorder’s own submissions stay cheap.',
          ),
      active: entry.active,
      count: entry.count,
      firstSeenText: clock(entry.firstSeenMs),
      lastSeenText:
        state.phase === 'current'
          ? text(
              `vor ${duration(state.nowMs - entry.lastSeenMs)}`,
              `${duration(state.nowMs - entry.lastSeenMs)} ago`,
            )
          : clock(entry.lastSeenMs),
      worstText: audio ? '1 audio source degraded to silence' : `${entry.worst} ms`,
      budgetText: entry.budget === null ? text('kein Budget', 'no budget') : `${entry.budget} ms`,
      totalActiveText: duration(
        entry.active ? state.nowMs - entry.occurrences.at(-1)!.startMs : entry.totalActiveMs,
      ),
      occurrences: entry.occurrences,
      logExcerpt: `[fixture] ${clock(entry.firstSeenMs)} ${entry.entryId}\n${audio ? 'A synthetic audio input is unavailable; missing samples are represented by silence.' : 'Synthetic recorder GPU timing: worst 18.4 ms, frame budget 16.67 ms.'}`,
      compensation:
        state.phase === 'current' && audio
          ? text(
              'Stille stellt in diesem Beispiel das fehlende Signal dar.',
              'Silence represents the missing input in this fixture.',
            )
          : '',
      fixId: state.phase === 'current' && audio ? 'fix.audio.check_devices' : '',
      fixLabel:
        state.phase === 'current' && audio ? text('Audiogeräte prüfen', 'Check audio devices') : '',
      expanded: state.expanded[entry.entryId] ?? false,
    };
  });
}

export function ledgerLogs(state: LedgerSessionState) {
  return state.entries.map((entry) => ({
    time: `${clock(entry.firstSeenMs)}.${String(entry.firstSeenMs % 1000).padStart(3, '0')}`,
    level: 'warning',
    area: entry.entryId === 'rec.audio.degraded' ? 'Audio' : 'Video',
    entryId: entry.entryId,
    message:
      entry.entryId === 'rec.audio.degraded'
        ? '[fixture] rec.audio.degraded · Synthetic audio input unavailable; silence retained in session evidence.'
        : '[fixture] rec.gpu.contention · Synthetic GPU work 18.4 ms against 16.67 ms budget.',
  }));
}
