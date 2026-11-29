import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AppShell } from '../src/windows/AppShell';
import { ThemeProvider } from '../src/tokens/theme';

describe('application session state', () => {
  it('retains edited settings and audio tracks across application navigation', () => {
    render(
      <ThemeProvider locale="en">
        <AppShell surface="settings" />
      </ThemeProvider>,
    );
    fireEvent.change(screen.getByRole('combobox', { name: 'Container' }), {
      target: { value: 'MP4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Track' }));
    expect(screen.getByText('Audio 2', { exact: true })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('combobox', { name: 'Container' })).toHaveValue('MP4');
    expect(screen.getByText('Audio 2', { exact: true })).toBeVisible();
  });
});
