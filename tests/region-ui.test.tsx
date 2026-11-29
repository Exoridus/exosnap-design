import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RegionSelection } from '../src/windows/RegionSelection';
import { ThemeProvider } from '../src/tokens/theme';
import type { RegionRect } from '../src/mocks/region';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe('native region keyboard and capture ownership', () => {
  it('starts empty with a disabled Apply action, without inventing a selection from arrow keys', () => {
    render(
      <ThemeProvider locale="en">
        <RegionSelection />
      </ThemeProvider>,
    );
    const selector = screen.getByRole('group', { name: 'Capture region selector' });
    expect(screen.getByRole('button', { name: 'Use selected region' })).toBeDisabled();
    expect(
      screen.getByText('Drag to select · Arrow keys move · Shift + arrows resize'),
    ).toBeInTheDocument();
    fireEvent.keyDown(selector, { key: 'ArrowRight' });
    fireEvent.keyDown(selector, { key: 'Enter' });
    expect(screen.queryByRole('button', { name: /Resize capture region/ })).not.toBeInTheDocument();
    expect(selector).toHaveAttribute('data-phase', 'selecting');
  });
  it('announces physical source dimensions, applies a keyboard-composed normalized region and locks further editing', () => {
    let applied: RegionRect | undefined;
    render(
      <ThemeProvider locale="en">
        <RegionSelection
          scenario="drawn"
          sourcePixelSize={{ width: 2560, height: 1600 }}
          onApply={(value) => {
            applied = value;
          }}
        />
      </ThemeProvider>,
    );
    const selector = screen.getByRole('group', { name: 'Capture region selector' });
    expect(screen.getByText('1536 × 960 px')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Resize capture region/ })).toHaveLength(4);
    fireEvent.keyDown(selector, { key: 'ArrowRight' });
    fireEvent.keyDown(selector, { key: 'ArrowDown', ctrlKey: true });
    fireEvent.keyDown(selector, { key: 'ArrowLeft', shiftKey: true });
    expect(screen.getByText('1485 × 960 px')).toBeInTheDocument();
    fireEvent.keyDown(selector, { key: 'Enter' });
    expect(applied?.x).toBeCloseTo(0.17);
    expect(applied?.y).toBeCloseTo(0.19);
    expect(applied?.width).toBeCloseTo(0.58);
    expect(applied?.height).toBeCloseTo(0.6);
    expect(selector).toHaveAttribute('data-phase', 'locked');
    expect(screen.getByRole('button', { name: 'Use selected region' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Resize capture region/ })).not.toBeInTheDocument();
    expect(screen.queryByText('1485 × 960 px')).not.toBeInTheDocument();
    fireEvent.keyDown(selector, { key: 'Escape' });
    expect(selector).toBeInTheDocument();
  });
  it('cancels an unlocked selection with Escape and notifies its owning surface', () => {
    let cancellations = 0;
    render(
      <ThemeProvider locale="en">
        <RegionSelection
          scenario="drawn"
          onCancel={() => {
            cancellations += 1;
          }}
        />
      </ThemeProvider>,
    );
    fireEvent.keyDown(screen.getByRole('group', { name: 'Capture region selector' }), {
      key: 'Escape',
    });
    expect(
      screen.queryByRole('group', { name: 'Capture region selector' }),
    ).not.toBeInTheDocument();
    expect(cancellations).toBe(1);
    expect(screen.getByRole('status')).toHaveTextContent('Region selection cancelled');
  });
  it('uses the same acceptance path for the visible Apply action', () => {
    let accepted = 0;
    render(
      <ThemeProvider locale="en">
        <RegionSelection
          scenario="drawn"
          onApply={() => {
            accepted += 1;
          }}
        />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Use selected region' }));
    expect(accepted).toBe(1);
    expect(screen.getByRole('group', { name: 'Capture region selector' })).toHaveAttribute(
      'data-phase',
      'locked',
    );
  });
  it('restores keyboard focus when an explicit preset reopens a cancelled overlay', () => {
    const view = render(
      <ThemeProvider locale="en">
        <RegionSelection scenario="drawn" />
      </ThemeProvider>,
    );
    fireEvent.keyDown(screen.getByRole('group', { name: 'Capture region selector' }), {
      key: 'Escape',
    });
    view.rerender(
      <ThemeProvider locale="en">
        <RegionSelection scenario="empty" />
      </ThemeProvider>,
    );
    expect(screen.getByRole('group', { name: 'Capture region selector' })).toHaveFocus();
  });
});
