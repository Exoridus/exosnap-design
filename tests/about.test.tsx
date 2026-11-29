import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { About } from '../src/windows/About';
import { ThemeProvider } from '../src/tokens/theme';

describe('native About metadata contract', () => {
  it('keeps released source identity separate from unavailable binary metadata', () => {
    render(
      <ThemeProvider locale="en">
        <About />
      </ThemeProvider>,
    );
    expect(screen.getByRole('link', { name: 'cee33654' })).toHaveAttribute(
      'href',
      'https://github.com/Exoridus/exosnap/commit/cee33654a26bb10e3ad020e62f75e2c4756d337b',
    );
    expect(screen.getByText('Unavailable')).toBeVisible();
    expect(
      screen.getByRole('region', { name: 'About ExoSnap' }).querySelectorAll('dt'),
    ).toHaveLength(6);
    expect(screen.queryByText('Unofficial build')).not.toBeInTheDocument();
  });
  it('copies explicit fixture details and offers selectable text if clipboard fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    render(
      <ThemeProvider locale="en">
        <About scenario="about-debug" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Unofficial build')).toBeVisible();
    expect(screen.getByText('Debug build')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Copy details' }));
    const fallback = screen.getByRole('textbox', { name: 'Details to copy' });
    expect((fallback as HTMLTextAreaElement).value).toContain('browser reference fixture');
    expect(
      within(screen.getByRole('region', { name: 'About ExoSnap' })).getByRole('status'),
    ).toHaveTextContent('Clipboard unavailable');
  });
});
