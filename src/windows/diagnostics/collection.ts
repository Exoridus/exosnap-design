import { diagnosticsFixture } from './fixtures';

export type DiagnosticsAdminPolicy = 'Without administrator rights' | 'Ask when enabled';
export type DiagnosticsCompanionPhase =
  'idle' | 'starting' | 'running' | 'missing' | 'declined' | 'failed' | 'stopping';
export interface DiagnosticsCollectionState {
  development: boolean;
  inDepth: boolean;
  companion: DiagnosticsCompanionPhase;
  outcome: 'running' | 'missing' | 'failed';
  kernelTraceOpen: boolean;
  dpcAvailable: boolean;
  samplePending: boolean;
}
export type DiagnosticsCollectionAction =
  | { type: 'reset'; scenario: string; development: boolean }
  | { type: 'toggle'; enabled: boolean; requestPrivileged: boolean }
  | { type: 'policy'; policy: DiagnosticsAdminPolicy }
  | { type: 'close' }
  | { type: 'advance' };

/** Session state is independent from authored Targets and the recording ledger. */
export function createDiagnosticsCollection(
  scenario: string,
  development = false,
): DiagnosticsCollectionState {
  const fixture = diagnosticsFixture(scenario, development);
  const target = development && scenario.startsWith('v012-companion-');
  const name = target ? scenario.slice('v012-companion-'.length) : '';
  const companion: DiagnosticsCompanionPhase =
    name === 'running' || name === 'waiting'
      ? 'running'
      : name === 'declined' || name === 'missing' || name === 'failed'
        ? name
        : 'idle';
  return {
    development: target,
    inDepth: fixture.inDepth,
    companion,
    outcome: name === 'missing' || name === 'failed' ? name : 'running',
    kernelTraceOpen: companion === 'running',
    dpcAvailable: name === 'running',
    samplePending: false,
  };
}

function stopCollection(state: DiagnosticsCollectionState): DiagnosticsCollectionState {
  const companion = ['starting', 'running', 'stopping'].includes(state.companion)
    ? 'stopping'
    : 'idle';
  if (
    state.companion === companion &&
    !state.kernelTraceOpen &&
    !state.dpcAvailable &&
    !state.samplePending
  )
    return state;
  return { ...state, companion, kernelTraceOpen: false, dpcAvailable: false, samplePending: false };
}

export function diagnosticsCollectionPending(state: DiagnosticsCollectionState) {
  return (
    state.development &&
    (state.companion === 'starting' || state.companion === 'stopping' || state.samplePending)
  );
}

export function diagnosticsCollectionReducer(
  state: DiagnosticsCollectionState,
  action: DiagnosticsCollectionAction,
): DiagnosticsCollectionState {
  switch (action.type) {
    case 'reset':
      return createDiagnosticsCollection(action.scenario, action.development);
    case 'policy':
      return state.development && action.policy === 'Without administrator rights'
        ? stopCollection(state)
        : state;
    case 'close':
      return state.development ? { ...stopCollection(state), inDepth: false } : state;
    case 'toggle':
      if (state.inDepth === action.enabled || state.companion === 'stopping') return state;
      if (!state.development) return { ...state, inDepth: action.enabled };
      if (!action.enabled) return { ...stopCollection(state), inDepth: false };
      return {
        ...state,
        inDepth: true,
        companion: action.requestPrivileged ? 'starting' : 'idle',
        kernelTraceOpen: false,
        dpcAvailable: false,
        samplePending: false,
      };
    case 'advance':
      if (!state.development) return state;
      if (state.companion === 'stopping') return { ...state, companion: 'idle' };
      if (state.companion === 'starting')
        return {
          ...state,
          companion: state.outcome,
          kernelTraceOpen: state.outcome === 'running',
          samplePending: state.outcome === 'running',
        };
      if (state.companion === 'running' && state.samplePending)
        return { ...state, dpcAvailable: true, samplePending: false };
      return state;
  }
}

/** Optional source availability is never inferred from recording or elevation. */
export function diagnosticsDpcSource(
  state: DiagnosticsCollectionState,
  text: (de: string, en: string) => string,
) {
  if (!state.inDepth) return { label: text('Nicht angefordert', 'Not requested'), tone: 'idle' };
  if (state.dpcAvailable) return { label: text('Wird gemessen', 'Measuring'), tone: 'measuring' };
  switch (state.companion) {
    case 'starting':
      return { label: text('Wird gestartet', 'Starting'), tone: 'partial' };
    case 'running':
      return state.kernelTraceOpen
        ? {
            label: text('Warten auf Kernel-Trace-Daten', 'Waiting for kernel trace data'),
            tone: 'partial',
          }
        : {
            label: text(
              'Nicht verfügbar - Kernel-Trace läuft nicht',
              'Unavailable - kernel trace not running',
            ),
            tone: 'unavailable',
          };
    case 'missing':
      return {
        label: text(
          'Erfordert ein verifiziertes ExoSnap-Paket in einem geschützten Ordner',
          'Requires a verified ExoSnap package in a protected folder',
        ),
        tone: 'unavailable',
      };
    case 'declined':
      return {
        label: text('Administratorzustimmung abgelehnt', 'Administrator approval declined'),
        tone: 'unavailable',
      };
    case 'failed':
      return {
        label: text(
          'Diagnose-Begleitprozess beendet oder inkompatibel',
          'Diagnostics companion stopped or incompatible',
        ),
        tone: 'unavailable',
      };
    case 'stopping':
      return { label: text('Wird beendet', 'Stopping'), tone: 'partial' };
    case 'idle':
      return {
        label: text('Diagnose mit Administratorrechten ist aus', 'Privileged diagnostics off'),
        tone: 'idle',
      };
  }
}
