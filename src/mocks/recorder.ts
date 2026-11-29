export type RecorderStatus =
  | 'no-source'
  | 'ready'
  | 'recording'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'recovery'
  | 'countdown';
export interface RecorderState {
  status: RecorderStatus;
  elapsed: number;
  source: string;
  systemAudio: boolean;
  microphone: boolean;
  webcam: boolean;
  failure: 'encoder' | 'audio' | 'output' | null;
  countdown: number;
}
export type RecorderAction =
  | { type: 'load'; scenario: string }
  | { type: 'start' | 'pause' | 'resume' | 'stop' | 'reset' | 'recover' | 'countdown' }
  | { type: 'tick'; milliseconds: number }
  | { type: 'source'; source: string }
  | { type: 'toggle'; device: 'systemAudio' | 'microphone' | 'webcam' }
  | { type: 'failure'; failure: 'encoder' | 'audio' | 'output' };
export function createRecorder(scenario = 'ready'): RecorderState {
  const name = scenario.replace(/^record-/, '');
  const status: RecorderStatus =
    name === 'no-source'
      ? 'no-source'
      : name.includes('recording')
        ? 'recording'
        : name === 'paused'
          ? 'paused'
          : name === 'completed'
            ? 'completed'
            : name.includes('recovery')
              ? 'recovery'
              : name === 'countdown'
                ? 'countdown'
                : [
                      'blocked',
                      'failed',
                      'unavailable',
                      'encoder-unavailable',
                      'output-unwritable',
                      'audio-unavailable',
                    ].includes(name)
                  ? 'failed'
                  : 'ready';
  return {
    status,
    elapsed: ['recording', 'paused', 'completed'].includes(status) ? 12500 : 0,
    source: status === 'no-source' ? '' : 'Display 1',
    systemAudio: true,
    microphone: false,
    webcam: false,
    failure: name.includes('audio')
      ? 'audio'
      : name.includes('output')
        ? 'output'
        : status === 'failed'
          ? 'encoder'
          : null,
    countdown: 3,
  };
}
export function recorderReducer(s: RecorderState, a: RecorderAction): RecorderState {
  const locked = s.status === 'recording' || s.status === 'paused';
  switch (a.type) {
    case 'load':
      return createRecorder(a.scenario);
    case 'start':
      return s.status === 'ready' && s.source && s.failure !== 'encoder' && s.failure !== 'output'
        ? { ...s, status: 'recording', elapsed: 0 }
        : s;
    case 'pause':
      return s.status === 'recording' ? { ...s, status: 'paused' } : s;
    case 'resume':
      return s.status === 'paused' ? { ...s, status: 'recording' } : s;
    case 'stop':
      return locked ? { ...s, status: 'completed' } : s;
    case 'reset':
      return { ...createRecorder(s.source ? 'ready' : 'no-source'), source: s.source };
    case 'recover':
      return { ...s, status: s.source ? 'ready' : 'no-source', failure: null };
    case 'source':
      return locked ? s : { ...s, source: a.source, status: a.source ? 'ready' : 'no-source' };
    case 'toggle':
      return { ...s, [a.device]: !s[a.device] };
    case 'failure':
      return {
        ...s,
        failure: a.failure,
        status: a.failure === 'audio' && locked ? s.status : 'failed',
      };
    case 'countdown':
      return s.status === 'ready' && s.source
        ? { ...s, status: 'countdown', countdown: 3, elapsed: 0 }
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
