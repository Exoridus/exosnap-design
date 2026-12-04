import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesignContext } from '../src/inspector/context';
import { createDocument } from '../src/inspector/format';
import { ThemeProvider } from '../src/tokens/theme';
import { InstallerWindow } from '../src/windows/auxiliary/InstallerWindow';

function fixture(scenario: string, development = true, kind: 'setup' | 'updater' = 'setup') {
  const document = {
    ...createDocument('development-target', { locale: 'en' }),
    ...(development
      ? {
          development: {
            version: '0.12' as const,
            sourceCommit: '6eeebec5f805cac09e342285cc8f029ba61b2c6c',
          },
        }
      : {}),
  };
  return (
    <ThemeProvider locale="en">
      <DesignContext.Provider
        value={{
          document,
          enabled: false,
          selected: null,
          registry: new Map(),
          register: () => () => {},
          select: () => {},
          change: () => {},
          patch: () => {},
        }}
      >
        <InstallerWindow kind={kind} scenario={scenario} />
      </DesignContext.Provider>
    </ThemeProvider>
  );
}
function mount(scenario: string, development = true, kind: 'setup' | 'updater' = 'setup') {
  return render(fixture(scenario, development, kind));
}

afterEach(() => vi.useRealTimers());

describe('v0.12 Setup development Targets', () => {
  it('discards the development session when its source metadata is removed', () => {
    const view = mount('v012-install');
    expect(screen.getByRole('button', { name: 'Install' })).toBeVisible();
    view.rerender(fixture('v012-install', false));
    expect(screen.getByRole('heading', { name: 'Scenario unavailable' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument();
  });
  it('requires explicit development metadata before accepting a new scene', () => {
    mount('v012-install', false);
    expect(screen.getByRole('heading', { name: 'Scenario unavailable' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument();
  });

  it('installs for the current account without an elevation indicator when the runtime is present', () => {
    vi.useFakeTimers();
    mount('v012-install');
    expect(screen.getByText(/For your Windows account/)).toBeVisible();
    expect(screen.getByText(/separate Setup-AllUsers.exe download/)).toBeVisible();
    expect(screen.getByText('C:\\Users\\Example\\AppData\\Local\\Programs\\ExoSnap')).toBeVisible();
    const install = screen.getByRole('button', { name: 'Install' });
    expect(install.querySelector('.exo-icon')).toBeNull();
    const shortcut = screen.getByRole('checkbox', { name: 'Create a desktop shortcut' });
    expect(shortcut).not.toBeChecked();
    fireEvent.click(shortcut);
    fireEvent.click(install);
    expect(screen.getByRole('button', { name: 'Close Setup' })).toBeDisabled();
    act(() => vi.advanceTimersByTime(9000));
    expect(screen.getByRole('heading', { name: 'ExoSnap is installed' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Launch ExoSnap' }));
    expect(screen.getByRole('status')).toHaveTextContent('launch requested · simulation');
  });

  it.each(['v012-install-machine', 'v012-install-prerequisite'])(
    'shows required approval for %s without offering a scope switch',
    (scenario) => {
      mount(scenario);
      const install = screen.getByRole('button', { name: 'Install' });
      expect(install.querySelector('.exo-icon')).not.toBeNull();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
      if (scenario.endsWith('prerequisite'))
        expect(
          screen.getByText(/Microsoft Visual C\+\+ Runtime requires administrator approval/),
        ).toBeVisible();
      else expect(screen.getByText('For everyone on this computer.')).toBeVisible();
    },
  );

  it('keeps pending updates distinct from fresh installation and cancels safely during apply', () => {
    vi.useFakeTimers();
    mount('v012-update');
    expect(screen.getByRole('heading', { name: 'Update ExoSnap' })).toBeVisible();
    expect(screen.getByText('0.11.0 → 0.12.0')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(screen.getByText('0.11.0 → 0.12.0')).toBeVisible();
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow');
    act(() => vi.advanceTimersByTime(600));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel Setup' }),
    );
    expect(screen.getByRole('button', { name: 'Close Setup' })).toBeDisabled();
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole('heading', { name: 'Setup was cancelled' })).toBeVisible();
  });

  it('prevents an elevated host from selecting local-data deletion', () => {
    mount('v012-uninstall-elevated');
    expect(screen.getByRole('checkbox', { name: 'Also delete my ExoSnap data' })).toBeDisabled();
    expect(screen.getByText(/Run Setup without administrator elevation/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Uninstall Remove ExoSnap from this computer' }),
    );
    expect(screen.getByRole('checkbox', { name: 'Also delete my ExoSnap data' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Uninstall' }).querySelector('.exo-icon')).toBeNull();
  });

  it('keeps declined approval distinct from an installer failure', () => {
    mount('v012-denied');
    expect(screen.getByRole('heading', { name: 'Setup was cancelled' })).toBeVisible();
    expect(screen.getByText('Administrator approval was declined. Setup stopped.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    expect(screen.queryByText(/1603/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('status')).toHaveTextContent('Window closed');
  });

  it.each([
    ['v012-scope-conflict', 'ExoSnap is installed for all users. Use Setup-AllUsers.exe.'],
    [
      'v012-external-owner',
      'This installation is maintained by an MSI installer or package manager. Use that installer to maintain it.',
    ],
  ])('refuses %s and keeps the reason available in Details and the log', (scenario, reason) => {
    mount(scenario);
    expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.getByRole('dialog')).toHaveTextContent(reason);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open log' }));
    expect(screen.getByRole('status')).toHaveTextContent(reason);
  });
});

describe('v0.12 updater development Targets', () => {
  it('retries declined approval at installation without downloading the verified package again', () => {
    vi.useFakeTimers();
    mount('v012-uac-declined', true, 'updater');
    expect(
      screen.getByRole('heading', { name: 'Administrator approval was canceled' }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByRole('heading', { name: 'Installing new files' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Close unavailable while updating' })).toBeDisabled();
    act(() => vi.advanceTimersByTime(3600));
    expect(screen.getByRole('heading', { name: 'Version 0.12.0 is ready' })).toBeVisible();
  });

  it('offers only Close for an externally maintained installation', () => {
    mount('v012-package-manager', true, 'updater');
    expect(
      screen.getByRole('heading', { name: 'Update this installation with its package manager' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('status')).toHaveTextContent('Window closed');
  });
});
