import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RecordPreviewChrome } from '../src/components/RecordPreviewChrome';
import { ThemeProvider } from '../src/tokens/theme';

const props = () => ({
  formatText: '1920×1080 · AV1 · 60 CFR',
  sourceText: 'Display: Display 1',
  sourceGlyph: 'display',
  sourceEnabled: true,
  onSourceRequested: vi.fn(),
  onWebcamRequested: vi.fn(),
  onControllerRequested: vi.fn(),
});

describe('released preview chrome', () => {
  it('locks the source while preserving independently editable controller access', async () => {
    const user = userEvent.setup();
    const callbacks = props();
    render(
      <ThemeProvider locale="en">
        <RecordPreviewChrome
          {...callbacks}
          sourceEnabled={false}
          overlayEnabled={false}
          controllerAvailable
          controllerEditable
        />
      </ThemeProvider>,
    );
    const source = screen.getByRole('button', { name: 'Display: Display 1' });
    expect(source).toBeDisabled();
    expect(source).toHaveAttribute('aria-description', 'Source is locked while recording');
    await user.click(source);
    await user.click(screen.getByRole('button', { name: 'Add overlay' }));
    expect(screen.getByRole('menuitem', { name: 'Add webcam' })).toBeDisabled();
    await user.click(screen.getByRole('menuitem', { name: 'Add controller' }));
    expect(callbacks.onSourceRequested).not.toHaveBeenCalled();
    expect(callbacks.onControllerRequested).toHaveBeenCalledOnce();
    expect(callbacks.onControllerRequested).toHaveBeenCalledWith(
      screen.getByRole('button', { name: 'Add overlay' }),
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('uses native Add/settings labels and disables an unavailable controller', async () => {
    const user = userEvent.setup();
    const callbacks = props();
    render(
      <ThemeProvider locale="en">
        <RecordPreviewChrome
          {...callbacks}
          webcamEnabled
          controllerEnabled
          initialOverlayMenuOpen
        />
      </ThemeProvider>,
    );
    expect(screen.getByRole('menuitem', { name: 'Controller settings' })).toBeDisabled();
    await user.click(screen.getByRole('menuitem', { name: 'Webcam settings' }));
    expect(callbacks.onWebcamRequested).toHaveBeenCalledOnce();
    expect(callbacks.onControllerRequested).not.toHaveBeenCalled();
  });

  it('keeps the menu in the logical canvas and restores the anchor on Escape', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <div data-testid="desktop-viewport">
          <RecordPreviewChrome {...props()} controllerAvailable />
        </div>
      </ThemeProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Add overlay' });
    await user.click(trigger);
    expect(within(screen.getByTestId('desktop-viewport')).getByRole('menu')).toBeVisible();
    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Add controller' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('shows caller-owned live statistics and fixed-dark ink in light appearance', () => {
    const view = render(
      <ThemeProvider locale="en" theme="light" accent="violet">
        <RecordPreviewChrome
          {...props()}
          metricsVisible
          dropsText="7"
          driftText="-8 ms"
          sizeText="812 MB"
        />
      </ThemeProvider>,
    );
    const metrics = screen.getByRole('status', { name: 'Live recording statistics' });
    expect(metrics).toHaveTextContent('7 Drops');
    expect(metrics).toHaveTextContent('A/V -8 ms');
    expect(metrics).toHaveTextContent('812 MB');
    const chrome = view.container.querySelector<HTMLElement>('.exo-record-preview-chrome')!;
    expect(chrome.style.getPropertyValue('--record-overlay-ink')).toBe('#F1F1EF');
    expect(chrome.style.getPropertyValue('--record-overlay-accent')).toBe('#B6A7E6');
  });
});
