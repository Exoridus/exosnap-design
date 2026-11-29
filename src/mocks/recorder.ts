import { createSourcePickerPreferences, type SourcePickerPreferences } from './sourcePicker';

export type RecorderStatus =
  | 'no-source'
  | 'ready'
  | 'recording'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'recovery'
  | 'countdown'
  | 'preparing'
  | 'finalizing';
export interface RecorderState {
  status: RecorderStatus;
  elapsed: number;
  savingProgress: number;
  source: string;
  sourceId: string;
  sourceKind: 'display' | 'window' | 'region';
  sourcePreferences: SourcePickerPreferences;
  systemAudio: boolean;
  microphone: boolean;
  webcam: boolean;
  failure: 'encoder' | 'audio' | 'output' | null;
  countdown: number;
  countdownDuration: 3 | 5 | 10;
}
export type RecorderAction =
  | { type: 'load'; scenario: string }
  | { type: 'start' | 'pause' | 'resume' | 'stop' | 'reset' | 'recover' }
  | { type: 'countdown'; seconds?: 3 | 5 | 10 }
  | { type: 'tick'; milliseconds: number }
  | { type: 'source'; source: string; identity?: string; kind?: RecorderState['sourceKind'] }
  | { type: 'source-preferences'; preferences: SourcePickerPreferences }
  | { type: 'toggle'; device: 'systemAudio' | 'microphone' | 'webcam' }
  | { type: 'failure'; failure: 'encoder' | 'audio' | 'output' };
export function createRecorder(scenario = 'ready'): RecorderState {
  const name = scenario.replace(/^record-/, '');
  const status: RecorderStatus =
    name === 'preparing'
      ? 'preparing'
      : name === 'finalizing-stopping' || name === 'finalizing-saving' || name === 'finalizing'
        ? 'finalizing'
        : name === 'no-source'
          ? 'no-source'
          : ['recording', 'recording-after-countdown', 'recording-audio-degraded'].includes(name)
            ? 'recording'
            : name === 'paused'
              ? 'paused'
              : name === 'completed'
                ? 'completed'
                : ['recovery', 'recovery-multi'].includes(name)
                  ? 'recovery'
                  : ['countdown', 'countdown-3', 'countdown-2', 'countdown-1'].includes(name)
                    ? 'countdown'
                    : [
                          'blocked',
                          'failed',
                          'unavailable',
                          'encoder-unavailable',
                          'output-unwritable',
                          'audio-unavailable',
                          'recording-error',
                        ].includes(name)
                      ? 'failed'
                      : 'ready';
  return {
    status,
    savingProgress: name === 'finalizing-saving' ? 0.42 : -1,
    elapsed: ['recording', 'paused', 'completed'].includes(status) ? 12500 : 0,
    source: status === 'no-source' ? '' : 'Display 1',
    sourceId: status === 'no-source' ? '' : 'display-1',
    sourceKind: 'display',
    sourcePreferences: createSourcePickerPreferences(),
    systemAudio: true,
    microphone: false,
    webcam: false,
    failure: name.includes('audio')
      ? 'audio'
      : name.includes('output')
        ? 'output'
        : status === 'failed' && name !== 'recording-error'
          ? 'encoder'
          : null,
    countdown: name === 'countdown-1' ? 1 : name === 'countdown-2' ? 2 : 3,
    countdownDuration: 3,
  };
}
export function recorderReducer(s: RecorderState, a: RecorderAction): RecorderState {
  const locked = s.status === 'recording' || s.status === 'paused';
  switch (a.type) {
    case 'load':
      return createRecorder(a.scenario);
    case 'start':
      return ['ready', 'completed'].includes(s.status) &&
        s.source &&
        s.failure !== 'encoder' &&
        s.failure !== 'output'
        ? { ...s, status: 'recording', elapsed: 0 }
        : s;
    case 'pause':
      return s.status === 'recording' ? { ...s, status: 'paused' } : s;
    case 'resume':
      return s.status === 'paused' ? { ...s, status: 'recording' } : s;
    case 'stop':
      return locked ? { ...s, status: 'completed' } : s;
    case 'reset':
      return {
        ...s,
        status: s.source ? 'ready' : 'no-source',
        elapsed: 0,
        failure: null,
        countdown: 3,
      };
    case 'recover':
      return { ...s, status: s.source ? 'ready' : 'no-source', failure: null };
    case 'source':
      return locked || ['countdown', 'preparing', 'finalizing'].includes(s.status)
        ? s
        : {
            ...s,
            source: a.source,
            sourceId: a.identity ?? a.source,
            sourceKind: a.kind ?? s.sourceKind,
            status: a.source ? 'ready' : 'no-source',
          };
    case 'source-preferences':
      return { ...s, sourcePreferences: a.preferences };
    case 'toggle':
      return ['preparing', 'finalizing', 'failed'].includes(s.status) ||
        (s.status === 'countdown' && a.device !== 'webcam')
        ? s
        : { ...s, [a.device]: !s[a.device] };
    case 'failure':
      return {
        ...s,
        failure: a.failure,
        status: a.failure === 'audio' && locked ? s.status : 'failed',
      };
    case 'countdown':
      return ['ready', 'completed'].includes(s.status) &&
        s.source &&
        s.failure !== 'encoder' &&
        s.failure !== 'output'
        ? {
            ...s,
            status: 'countdown',
            countdown: a.seconds ?? 3,
            countdownDuration: a.seconds ?? 3,
            elapsed: 0,
          }
        : s;
    case 'tick': {
      const ms = Math.max(0, Math.min(60000, Number.isFinite(a.milliseconds) ? a.milliseconds : 0));
      if (s.status === 'countdown') {
        const countdown = Math.max(0, s.countdown - ms / 1000);
        return { ...s, countdown, status: countdown === 0 ? 'recording' : 'countdown' };
      }
      return s.status === 'recording' ? { ...s, elapsed: s.elapsed + ms } : s;
    }
  }
}
export function formatDuration(ms: number) {
  const sec = Math.floor(ms / 1000);
  return [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
