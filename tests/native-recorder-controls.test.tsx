import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ThemeProvider } from '../src/tokens/theme';
import { RecordSplitButton } from '../src/components/RecordSplitButton';
import { PreviewMetricsOverlay } from '../src/components/PreviewMetricsOverlay';
import {
  SceneItemContextMenu,
  sameSceneItemTarget,
  type SceneItemMenuEntry,
  type SceneItemMenuTarget,
} from '../src/components/SceneItemContextMenu';
import { ShellTray, type ShellTrayProps } from '../src/windows/ShellTray';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(() => vi.useRealTimers());
const english = (children: ReactNode) => <ThemeProvider locale="en">{children}</ThemeProvider>;

describe('released Record split control', () => {
  it('keeps a menu open for outer authoring controls and dismisses on a press elsewhere inside the application', () => {
    render(
      english(
        <>
          <button type="button">Export PNG</button>
          <div data-testid="desktop-viewport">
            <RecordSplitButton canStart onStart={vi.fn()} onCancelCountdown={vi.fn()} />
          </div>
        </>,
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start with a countdown' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Export PNG' }));
    expect(screen.getByRole('menu', { name: 'Countdown' })).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByTestId('desktop-viewport'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
  it('starts now after synchronously clearing the old delay, and offers exactly 3/5/10 seconds', () => {
    const calls: string[] = [];
    render(
      english(
        <RecordSplitButton
          canStart
          onCountdownChange={(seconds) => calls.push(`delay:${seconds}`)}
          onStart={(seconds) => calls.push(`start:${seconds}`)}
          onCancelCountdown={vi.fn()}
        />,
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start recording' }));
    expect(calls).toEqual(['delay:0', 'start:0']);
    fireEvent.click(screen.getByRole('button', { name: 'Start with a countdown' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      '3 seconds',
      '5 seconds',
      '10 seconds',
    ]);
    fireEvent.click(screen.getByRole('menuitem', { name: '5 seconds' }));
    expect(calls).toEqual(['delay:0', 'start:0', 'delay:5', 'start:5']);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('keeps cancellation available during countdown and never changes the delay when cancelling', () => {
    const onCancelCountdown = vi.fn();
    const onStart = vi.fn();
    const onCountdownChange = vi.fn();
    render(
      english(
        <RecordSplitButton
          canStart={false}
          countdownActive
          onCancelCountdown={onCancelCountdown}
          onStart={onStart}
          onCountdownChange={onCountdownChange}
        />,
      ),
    );
    expect(screen.getByRole('button', { name: 'Start with a countdown' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel countdown' }));
    expect(onCancelCountdown).toHaveBeenCalledOnce();
    expect(onStart).not.toHaveBeenCalled();
    expect(onCountdownChange).not.toHaveBeenCalled();
  });

  it('opens after 250 ms hover, stays open on the way to the menu, and remains in the captured canvas', () => {
    vi.useFakeTimers();
    render(
      english(
        <div data-testid="desktop-viewport">
          <RecordSplitButton canStart onStart={vi.fn()} onCancelCountdown={vi.fn()} />
        </div>,
      ),
    );
    const trigger = screen.getByRole('button', { name: 'Start with a countdown' });
    fireEvent.pointerEnter(trigger);
    act(() => vi.advanceTimersByTime(249));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    fireEvent.pointerLeave(trigger);
    expect(within(screen.getByTestId('desktop-viewport')).getByRole('menu')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: '3 seconds' }), { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('distinguishes unmeasured finalizing from measured progress and disables the busy start', () => {
    const props = {
      canStart: false,
      finalizing: true,
      onStart: vi.fn(),
      onCancelCountdown: vi.fn(),
    };
    const view = render(english(<RecordSplitButton {...props} />));
    expect(screen.getByRole('button', { name: 'Finalizing recording' })).toHaveTextContent(
      /^Finalizing…$/,
    );
    expect(screen.getByRole('button', { name: 'Finalizing recording' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Start with a countdown' })).toBeDisabled();
    view.rerender(english(<RecordSplitButton {...props} savingProgress={0.426} />));
    expect(screen.getByRole('button', { name: 'Finalizing recording' })).toHaveTextContent(
      'Finalizing… 43%',
    );
  });
});

const target: SceneItemMenuTarget = {
  sourceId: 'camera-source',
  itemId: 'camera-item',
  runtime: '7',
  editRevision: '12',
  editable: true,
  canBringToFront: false,
  canSendToBack: true,
  outputVisible: true,
};
const entry: SceneItemMenuEntry = {
  sourceId: target.sourceId,
  itemId: target.itemId,
  runtime: target.runtime,
  action: 'device',
  label: 'Input device',
  value: 'automatic',
  valueLabel: 'Automatic',
  enabled: true,
  choices: [
    { value: 'automatic', label: 'Automatic' },
    { value: 'camera-2', label: 'Camera 2' },
    { value: 'removed', label: 'Unavailable camera', selectable: false },
  ],
};

describe('released scene item context menu', () => {
  it('places source choices before host commands and carries the exact captured identity', () => {
    const onCommand = vi.fn();
    const onClose = vi.fn();
    render(
      english(
        <SceneItemContextMenu
          open
          target={target}
          currentTarget={target}
          entries={[entry]}
          onCommand={onCommand}
          onChoice={vi.fn()}
          onClose={onClose}
        />,
      ),
    );
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Input deviceAutomatic',
      'Bring to front',
      'Send to back',
      'Hide from recording',
      'Remove',
    ]);
    expect(screen.getByRole('menuitem', { name: 'Bring to front' })).toBeDisabled();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Send to back' }));
    expect(onCommand).toHaveBeenCalledExactlyOnceWith(
      {
        sourceId: target.sourceId,
        itemId: target.itemId,
        runtime: target.runtime,
        editRevision: target.editRevision,
      },
      'back',
    );
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('marks the selected source choice, blocks unavailable choices, and dispatches its source action', () => {
    const onChoice = vi.fn();
    render(
      english(
        <SceneItemContextMenu
          open
          target={target}
          currentTarget={target}
          entries={[entry]}
          onCommand={vi.fn()}
          onChoice={onChoice}
          onClose={vi.fn()}
        />,
      ),
    );
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Input device Automatic' }), {
      key: 'ArrowRight',
    });
    expect(screen.getByRole('menuitemradio', { name: 'Automatic' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('menuitemradio', { name: 'Unavailable camera' })).toBeDisabled();
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Camera 2' }));
    expect(onChoice).toHaveBeenCalledExactlyOnceWith(entry, 'camera-2');
  });

  it('rejects old runtime/revision identity and disables an open menu after the item changes', () => {
    const callbacks = { onCommand: vi.fn(), onChoice: vi.fn(), onClose: vi.fn() };
    const view = render(
      english(
        <SceneItemContextMenu
          open
          target={target}
          currentTarget={target}
          entries={[entry]}
          {...callbacks}
        />,
      ),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: 'Input device Automatic' }));
    view.rerender(
      english(
        <SceneItemContextMenu
          open
          target={target}
          currentTarget={{ ...target, editRevision: '13' }}
          entries={[entry]}
          {...callbacks}
        />,
      ),
    );
    expect(screen.getByRole('menuitem', { name: 'Remove' })).toBeDisabled();
    expect(screen.getByRole('menuitemradio', { name: 'Camera 2' })).toBeDisabled();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Camera 2' }));
    expect(callbacks.onCommand).not.toHaveBeenCalled();
    expect(callbacks.onChoice).not.toHaveBeenCalled();
    expect(sameSceneItemTarget(target, { ...target, runtime: '8' })).toBe(false);
    expect(sameSceneItemTarget(target, null)).toBe(false);
  });

  it('rejects a mismatched source-entry payload even when the host target remains current', () => {
    const onChoice = vi.fn();
    const onRejected = vi.fn();
    render(
      english(
        <SceneItemContextMenu
          open
          target={target}
          currentTarget={target}
          entries={[{ ...entry, runtime: '6' }]}
          onCommand={vi.fn()}
          onChoice={onChoice}
          onClose={vi.fn()}
          onRejected={onRejected}
        />,
      ),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: 'Input device Automatic' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Camera 2' }));
    expect(onChoice).not.toHaveBeenCalled();
    expect(onRejected).toHaveBeenCalledOnce();
  });
});

describe('controlled native preview metrics', () => {
  it('requests expansion from its owner and uses distinct, precisely formatted source and scene rates', () => {
    const props = {
      frameReady: true,
      presentationRate: 60,
      sourceDeliveryRate: 30,
      frameTimeP95Ms: 16.8,
      frameTimeP99Ms: 17.2,
      onToggle: vi.fn(),
    };
    const view = render(english(<PreviewMetricsOverlay {...props} />));
    fireEvent.click(screen.getByRole('button', { name: 'Show scene metrics' }));
    expect(props.onToggle).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    view.rerender(english(<PreviewMetricsOverlay {...props} expanded />));
    expect(screen.getByRole('region', { name: 'Scene metrics' })).toHaveTextContent(
      'QML OVERLAY · NOT IN FRAME',
    );
    expect(screen.getByRole('region', { name: 'Scene metrics' })).toHaveTextContent(
      'Delivery 30.0 · scene 60.0 fps',
    );
    expect(screen.getByRole('region', { name: 'Scene metrics' })).toHaveTextContent(
      'p95 / p99 16.80 / 17.20 ms',
    );
    expect(screen.getByRole('button', { name: 'Hide scene metrics' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });
});

function trayProps(): ShellTrayProps {
  return {
    tooltip: 'ExoSnap — Ready',
    unreadCount: 3,
    recordItem: { text: 'Start recording', icon: 'record', enabled: true, action: 'start' },
    pauseResumeItem: { text: 'Pause recording', icon: 'pause', enabled: false, action: 'pause' },
    stopItem: { text: 'Stop recording', icon: 'stop', enabled: false, action: 'stop' },
    onTransport: vi.fn(),
    onShowWindow: vi.fn(),
    onOpenOutputFolder: vi.fn(),
    onNotifications: vi.fn(),
    onQuit: vi.fn(),
  };
}
describe('native tray presentation', () => {
  it('activates the window on click and keeps all transport commands in its context menu', () => {
    const props = trayProps();
    render(english(<ShellTray {...props} />));
    fireEvent.click(screen.getByRole('button', { name: props.tooltip }));
    expect(props.onShowWindow).toHaveBeenCalledOnce();
    expect(props.onTransport).not.toHaveBeenCalled();
    fireEvent.contextMenu(screen.getByRole('button', { name: props.tooltip }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Start recording',
      'Pause recording',
      'Stop recording',
      'Show window',
      'Open output folder',
      'Notifications (3)',
      'Quit ExoSnap',
    ]);
    expect(screen.getByRole('menuitem', { name: 'Pause recording' })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: 'Stop recording' })).toBeDisabled();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Notifications (3)' }));
    expect(props.onNotifications).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('uses current capabilities and shows only the optional blocked reason as a disabled caption', () => {
    const props = trayProps();
    const view = render(english(<ShellTray {...props} />));
    fireEvent.keyDown(screen.getByRole('button', { name: props.tooltip }), {
      key: 'F10',
      shiftKey: true,
    });
    const unavailable = {
      ...props,
      blockedReason: 'Cannot record: select a source',
      recordItem: { ...props.recordItem, enabled: false },
    };
    view.rerender(english(<ShellTray {...unavailable} />));
    expect(screen.getAllByRole('menuitem')[0]).toHaveTextContent('Cannot record: select a source');
    expect(screen.getAllByRole('menuitem')[0]).toBeDisabled();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Start recording' }));
    expect(props.onTransport).not.toHaveBeenCalled();
    view.rerender(english(<ShellTray {...props} active={false} />));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
