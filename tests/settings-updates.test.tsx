import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createBuiltinPresetValues,
  createSettingsState,
  setSettingsValue,
} from '../src/mocks/settings';
import { ThemeProvider } from '../src/tokens/theme';
import { SettingsUpdatesSection } from '../src/windows/settings/SettingsSections';
import { applyPresetValues } from '../src/windows/settings/presetCodec';

function updates(scenario = 'settings-standard') {
  const changes = vi.fn();
  function Session() {
    const [state, setState] = useState(() => createSettingsState(scenario));
    return (
      <ThemeProvider locale="en">
        <SettingsUpdatesSection
          values={state.values}
          onValueChange={(key, value) => {
            changes(key, value);
            setState((old) => setSettingsValue(old, key, value));
          }}
        />
      </ThemeProvider>
    );
  }
  return { ...render(<Session />), changes };
}

afterEach(() => vi.useRealTimers());

describe('Settings update ownership and results', () => {
  it('does not claim a fresh session is up to date before its first completed check', () => {
    vi.useFakeTimers();
    updates();
    expect(screen.queryByText(/is up to date/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    expect(screen.getByRole('button', { name: 'Checking…' })).toBeDisabled();
    expect(screen.queryByText(/is up to date/)).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByText('ExoSnap 0.11.0 is up to date')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Check for updates' })).toBeEnabled();
  });

  it('retains package-manager guidance during and after a successful check', () => {
    vi.useFakeTimers();
    updates('settings-update-managed');
    const guidance = screen.getByText(/Update through your package manager/);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    expect(guidance).toBeVisible();
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByText(/Update through your package manager/)).toBeVisible();
    expect(screen.getByText('ExoSnap 0.11.0 is up to date')).toBeVisible();
  });

  it('clears a failed check only after retry completes while retaining managed ownership', () => {
    vi.useFakeTimers();
    updates('settings-update-managed-update-failed');
    expect(screen.getByText('Update service unavailable')).toBeVisible();
    expect(screen.getByText(/Update through your package manager/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByRole('button', { name: 'Checking…' })).toBeDisabled();
    act(() => vi.advanceTimersByTime(500));
    expect(screen.queryByText('Update service unavailable')).not.toBeInTheDocument();
    expect(screen.getByText(/Update through your package manager/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Check for updates' })).toBeEnabled();
  });

  it('does not publish a completed check after leaving the Settings section', () => {
    vi.useFakeTimers();
    const { unmount, changes } = updates();
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    unmount();
    act(() => vi.advanceTimersByTime(500));
    expect(changes).not.toHaveBeenCalled();
  });

  it('preserves installation ownership and the check result when recording presets change', () => {
    const current = setSettingsValue(
      createSettingsState('settings-update-managed'),
      'updateState',
      'failed',
    );
    const builtin = createBuiltinPresetValues('Quality', current.values);
    const imported = createSettingsState();
    const restored = applyPresetValues(current, imported.values, imported.audioRouting);
    expect(builtin).toMatchObject({ quality: 'Ultra', updateManaged: true, updateState: 'failed' });
    expect(restored.values).toMatchObject({
      quality: 'High',
      updateManaged: true,
      updateState: 'failed',
    });
  });
});
