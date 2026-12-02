import { describe, expect, it } from 'vitest';
import { uniqueExperimentName } from '../src/inspector/persistence';

describe('duplicated experiment names', () => {
  it('finds an unused copy name without replacing an earlier copy', () => {
    expect(uniqueExperimentName('Header', ['Header', 'Header copy', 'Header copy 2'])).toBe(
      'Header copy 3',
    );
    expect(uniqueExperimentName('Header', ['Header'])).toBe('Header copy');
  });

  it('avoids names that would look identical after trimming or case changes', () => {
    expect(uniqueExperimentName(' Header ', ['HEADER COPY ', 'header copy 2'])).toBe(
      'Header copy 3',
    );
  });

  it('reserves space for every suffix when the original name fills the document limit', () => {
    const name = 'x'.repeat(100);
    const occupied = ['x'.repeat(95) + ' copy', 'x'.repeat(93) + ' copy 2'];
    const result = uniqueExperimentName(name, occupied);

    expect(result).toBe('x'.repeat(93) + ' copy 3');
    expect(result).toHaveLength(100);
  });

  it('does not split a Unicode character at the length boundary', () => {
    expect(uniqueExperimentName('x'.repeat(94) + '🙂', [])).toBe('x'.repeat(94) + ' copy');
  });
});
