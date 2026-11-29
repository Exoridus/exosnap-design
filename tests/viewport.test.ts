import { describe, expect, it } from 'vitest';
import { fitScale, normalizeWorkbenchGlobals } from '../src/workflows/viewport';

describe('portable Storybook viewport globals', () => {
  it('keeps Preview active for a serialized false value and validates shared URL input', () => {
    expect(
      normalizeWorkbenchGlobals({ edit: 'false', width: '1280', height: '800', theme: 'light' }),
    ).toEqual({ edit: false, width: 1280, height: 800, theme: 'light' });
    expect(normalizeWorkbenchGlobals({ edit: 'true' }).edit).toBe(true);
    expect(
      normalizeWorkbenchGlobals({ edit: 'yes', width: 'NaN', theme: 'unknown', scale: '0' }),
    ).toEqual({});
  });
  it('fits both axes without changing native application dimensions', () => {
    expect(fitScale(1280, 800, 1200, 400)).toBe(0.5);
    expect(fitScale(1280, 800, 640, 900)).toBe(0.5);
    expect(fitScale(480, 176, 1200, 700)).toBe(1);
  });
});
