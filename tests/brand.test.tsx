import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { Brand, nativeBrandSvg } from '../src/components/Brand';
import { ThemeProvider } from '../src/tokens/theme';

afterEach(() => vi.useRealTimers());
describe('native asset branding', () => {
  it('uses source optical profiles and only scales circle strokes', () => {
    const small = nativeBrandSvg('idle', 0, 'dark', 18);
    expect(small).toContain('r="13.7"');
    expect(small).toContain('stroke-width="2.1875"');
    expect(small).toContain('opacity="0.832"');
    expect(nativeBrandSvg('idle', 0, 'light', 18)).toContain('opacity="1"');
    expect(nativeBrandSvg('idle', 0, 'dark', 36)).toContain('stroke-width="1.925"');
    expect(nativeBrandSvg('idle', 0, 'dark', 72)).toContain('stroke-width="1.75"');
    expect(nativeBrandSvg('processing', 0, 'dark', 18)).toContain(
      'stroke-dasharray="3.25469 4.49457"',
    );
    expect(nativeBrandSvg('recording', -1, 'dark', 18)).toBe(
      nativeBrandSvg('recording', 5, 'dark', 18),
    );
  });
  it('retains the original outlined wordmark dimensions and semantic colors', () => {
    render(
      <ThemeProvider theme="light" accent="violet">
        <Brand />
      </ThemeProvider>,
    );
    const mark = screen.getByRole('img', { name: 'ExoSnap' });
    expect(mark.querySelector('.exo-brand-wordmark')).toHaveStyle({
      width: '56px',
      height: '14px',
    });
    expect(mark.querySelector('.exo-brand-wordmark svg')).toHaveAttribute(
      'viewBox',
      '1.09 -18.118 93.2 23.418',
    );
    expect(mark.querySelector('.exo-brand-wordmark path')).toHaveAttribute(
      'fill',
      'var(--exo-text)',
    );
    expect(mark.querySelectorAll('.exo-brand-mark circle')[2]).toHaveAttribute(
      'fill',
      'var(--exo-error)',
    );
    expect(mark.querySelector('strong')).toBeNull();
  });
  it('advances native frames at 250ms and resets when recording stops', () => {
    vi.useFakeTimers();
    const view = render(<Brand state="recording" />);
    const mark = screen.getByRole('img', { name: 'ExoSnap' });
    expect(mark).toHaveAttribute('data-mark-frame', '0');
    act(() => vi.advanceTimersByTime(250));
    expect(mark).toHaveAttribute('data-mark-frame', '1');
    act(() => vi.advanceTimersByTime(1250));
    expect(mark).toHaveAttribute('data-mark-frame', '0');
    view.rerender(<Brand state="paused" />);
    act(() => vi.advanceTimersByTime(1000));
    expect(mark).toHaveAttribute('data-mark-frame', '0');
    expect(mark).toHaveAttribute('data-mark-state', 'paused');
  });
});
