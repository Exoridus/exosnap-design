import { describe, expect, it } from 'vitest';
import { createRecorder, recorderReducer } from '../src/mocks/recorder';
describe('deterministic recorder lifecycle', () => {
  it('starts, pauses without counting time, resumes and reviews a completed recording', () => {
    let s = createRecorder('ready');
    s = recorderReducer(s, { type: 'start' });
    s = recorderReducer(s, { type: 'tick', milliseconds: 3500 });
    expect(s.elapsed).toBe(3500);
    s = recorderReducer(s, { type: 'pause' });
    s = recorderReducer(s, { type: 'tick', milliseconds: 10000 });
    expect(s.elapsed).toBe(3500);
    s = recorderReducer(s, { type: 'resume' });
    s = recorderReducer(s, { type: 'tick', milliseconds: 500 });
    s = recorderReducer(s, { type: 'stop' });
    expect(s.status).toBe('completed');
    expect(s.elapsed).toBe(4000);
  });
  it('prevents start without a source or encoder and recovers explicitly', () => {
    let s = createRecorder('no-source');
    expect(recorderReducer(s, { type: 'start' }).status).toBe('no-source');
    s = recorderReducer(s, { type: 'source', source: 'Display 1' });
    s = recorderReducer(s, { type: 'failure', failure: 'encoder' });
    expect(recorderReducer(s, { type: 'start' }).status).toBe('failed');
    expect(recorderReducer(s, { type: 'recover' }).status).toBe('ready');
  });
  it('ignores negative time and does not change sources while recording', () => {
    let s = recorderReducer(createRecorder('ready'), { type: 'start' });
    s = recorderReducer(s, { type: 'tick', milliseconds: -1 });
    expect(s.elapsed).toBe(0);
    expect(recorderReducer(s, { type: 'source', source: 'Other' }).source).toBe('Display 1');
  });
});
