import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../src/tokens/theme';
import {
  GamepadOverlayControls,
  GamepadOverlaySettingsPanel,
} from '../src/components/GamepadOverlayControls';
import {
  createGamepadOverlayState,
  gamepadDeviceIds,
  gamepadOverlayReducer,
  gamepadTarget,
  type GamepadOverlayState,
} from '../src/mocks/gamepadOverlay';

function Fixture({ initial, popup = false }: { initial: GamepadOverlayState; popup?: boolean }) {
  const [state, setState] = useState(initial);
  const Component = popup ? GamepadOverlayControls : GamepadOverlaySettingsPanel;
  return (
    <ThemeProvider locale="en">
      <Component
        state={state}
        onRequest={(request) => setState((current) => gamepadOverlayReducer(current, request))}
      />
    </ThemeProvider>
  );
}

describe('native Gamepad overlay controls', () => {
  it('renders the three ordered selectors and runtime Retry, with no unsupported legacy appearance controls', () => {
    render(<Fixture initial={createGamepadOverlayState()} />);
    expect(
      screen.getAllByRole('combobox').map((element) => element.getAttribute('aria-label')),
    ).toEqual(['Input device', 'View', 'Layout']);
    expect(
      within(screen.getByRole('combobox', { name: 'Layout' })).getAllByRole('option'),
    ).toHaveLength(21);
    expect(screen.getByRole('button', { name: 'Retry' })).toBeEnabled();
    expect(screen.getByRole('switch', { name: 'Gamepad overlay' })).toBeChecked();
    expect(screen.queryByRole('button', { name: 'Details' })).not.toBeInTheDocument();
    expect(screen.queryByText(/glass|glow/i)).not.toBeInTheDocument();
    expect(screen.getByText('Synthetic controller fixture')).toBeInTheDocument();
  });

  it('sends the exact source/item/runtime/revision/scope for all editing operations', () => {
    const state = createGamepadOverlayState('connected', true);
    const onRequest = vi.fn();
    render(
      <ThemeProvider locale="en">
        <GamepadOverlaySettingsPanel state={state} onRequest={onRequest} />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole('switch', { name: 'Gamepad overlay' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Layout' }), {
      target: { value: 'xbox_series' },
    });
    fireEvent.change(screen.getByRole('slider', { name: 'Gamepad opacity' }), {
      target: { value: '0.42' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRequest.mock.calls.map(([request]) => request)).toEqual([
      { type: 'enabled', target: gamepadTarget(state), value: false },
      {
        type: 'select',
        target: gamepadTarget(state),
        action: 'select-layout',
        value: 'xbox_series',
      },
      { type: 'opacity', target: gamepadTarget(state), value: 0.42 },
      { type: 'retry', target: gamepadTarget(state) },
    ]);
  });

  it('keeps an unsupported current 3D view visible and disabled while allowing 2D recovery', async () => {
    const user = userEvent.setup();
    render(<Fixture initial={createGamepadOverlayState('unsupported-3d')} />);
    const view = screen.getByRole('combobox', { name: 'View' });
    expect(view).toHaveValue('3d-normal');
    expect(within(view).getByRole('option', { name: '3D Normal' })).toBeDisabled();
    expect(within(view).getByRole('option', { name: '3D Ghost' })).toBeDisabled();
    expect(screen.getByRole('status', { name: 'Gamepad status' })).toHaveTextContent(
      '3D view requires a connected controller',
    );
    await user.selectOptions(view, '2d');
    expect(view).toHaveValue('2d');
    expect(screen.getByRole('status', { name: 'Gamepad status' })).toHaveTextContent(
      'Controller connected',
    );
  });

  it('keeps disconnected selections, locks existing values, and gates runtime actions independently', () => {
    const state = createGamepadOverlayState('disconnected');
    state.editable = false;
    state.opacity = 0.65;
    const view = render(
      <ThemeProvider locale="en">
        <GamepadOverlaySettingsPanel state={state} onRequest={vi.fn()} />
      </ThemeProvider>,
    );
    const device = screen.getByRole('combobox', { name: 'Input device' });
    expect(device).toHaveValue(gamepadDeviceIds.disconnected);
    expect(
      within(device).getByRole('option', { name: 'Selected controller (disconnected)' }),
    ).toBeInTheDocument();
    expect(device).toBeDisabled();
    expect(screen.getByRole('slider')).toBeDisabled();
    expect(screen.getByRole('slider')).toHaveValue('0.65');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled();
    view.rerender(
      <ThemeProvider locale="en">
        <GamepadOverlaySettingsPanel
          state={createGamepadOverlayState('no-runtime')}
          onRequest={vi.fn()}
        />
      </ThemeProvider>,
    );
    expect(screen.getByRole('combobox', { name: 'Input device' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled();
  });

  it('opens inside the captured viewport, preserves Tab navigation, and restores the trigger on Escape', async () => {
    const user = userEvent.setup();
    render(
      <div data-testid="desktop-viewport">
        <Fixture initial={createGamepadOverlayState()} popup />
      </div>,
    );
    const trigger = screen.getByRole('button', { name: 'Gamepad' });
    await user.click(trigger);
    const dialog = within(screen.getByTestId('desktop-viewport')).getByRole('dialog', {
      name: 'Gamepad overlay',
    });
    expect(within(dialog).getByRole('switch')).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByRole('combobox', { name: 'Input device' })).toHaveFocus();
    expect(dialog).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('supports the existing RecordPage preview action without adding another Gamepad button', () => {
    const onOpenChange = vi.fn();
    const onRequest = vi.fn();
    const view = render(
      <ThemeProvider locale="en">
        <button>Preview controller action</button>
        <GamepadOverlayControls
          state={createGamepadOverlayState('connected', true)}
          showButton={false}
          open
          onOpenChange={onOpenChange}
          onRequest={onRequest}
        />
      </ThemeProvider>,
    );
    expect(screen.queryByRole('button', { name: 'Gamepad' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Preview controller action' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    view.unmount();
  });

  it('updates the active recording source without changing a separate next-recording form', async () => {
    const user = userEvent.setup();
    render(
      <>
        <section aria-label="Active recording">
          <Fixture initial={createGamepadOverlayState('connected', true)} />
        </section>
        <section aria-label="Next recording">
          <Fixture initial={createGamepadOverlayState()} />
        </section>
      </>,
    );
    const active = within(screen.getByRole('region', { name: 'Active recording' }));
    const next = within(screen.getByRole('region', { name: 'Next recording' }));
    await user.selectOptions(
      active.getByRole('combobox', { name: 'Layout' }),
      'steam_deck_compact',
    );
    expect(active.getByRole('combobox', { name: 'Layout' })).toHaveValue('steam_deck_compact');
    expect(next.getByRole('combobox', { name: 'Layout' })).toHaveValue('auto');
    await user.selectOptions(
      active.getByRole('combobox', { name: 'Input device' }),
      gamepadDeviceIds.session,
    );
    expect(active.getByRole('status', { name: 'Gamepad status' })).toHaveTextContent(
      'session-only identity',
    );
    expect(next.getByRole('combobox', { name: 'Input device' })).toHaveValue('');
  });
});
