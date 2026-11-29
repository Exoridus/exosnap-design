import { describe, expect, it } from 'vitest';
import { requiresCompactBrand } from '../src/windows/useCompactBrand';

describe('native full-brand width decision', () => {
  it('keeps a full brand when its measured width exactly fits', () => {
    expect(
      requiresCompactBrand({ available: 860, brand: 122, navigation: 326, other: 392, gaps: 20 }),
    ).toBe(false);
  });
  it('compacts German recording chrome at 860 and 1000 without using a breakpoint', () => {
    const metrics = { brand: 122, other: 387.56, gaps: 20 };
    expect(requiresCompactBrand({ ...metrics, available: 860, navigation: 409.91 })).toBe(true);
    expect(requiresCompactBrand({ ...metrics, available: 1000, navigation: 489.91 })).toBe(true);
    expect(requiresCompactBrand({ ...metrics, available: 1280, navigation: 489.91 })).toBe(false);
  });
  it('responds to measured label demand at the same viewport width', () => {
    const metrics = { available: 860, brand: 122, navigation: 409.91, other: 333.22, gaps: 20 };
    expect(requiresCompactBrand(metrics)).toBe(true);
    expect(requiresCompactBrand({ ...metrics, navigation: 326.5 })).toBe(false);
    expect(requiresCompactBrand({ ...metrics, available: 900 })).toBe(false);
  });
});
