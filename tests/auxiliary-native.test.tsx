import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Auxiliary } from '../src/windows/auxiliary/AuxiliarySurface';
import { ThemeProvider } from '../src/tokens/theme';
import { CrashReportOverlay, type CrashDecision } from '../src/windows/auxiliary/ReportOverlays';

function fixture(surface: 'setup' | 'updater' | 'recovery', scenario: string) {
  return render(
    <ThemeProvider locale="en">
      <Auxiliary surface={surface} scenario={scenario} />
    </ThemeProvider>,
  );
}

describe('native auxiliary decisions', () => {
  it('presents the fixed Setup path and keeps the shortcut choice while opening the license', async () => {
    const user = userEvent.setup();
    fixture('setup', 'install');
    expect(screen.queryByRole('textbox', { name: 'Installation folder' })).not.toBeInTheDocument();
    expect(screen.getByText('C:\\Program Files\\ExoSnap')).toBeVisible();
    const shortcut = screen.getByRole('checkbox', { name: 'Create a desktop shortcut' });
    expect(shortcut).not.toBeChecked();
    await user.click(shortcut);
    await user.click(screen.getByRole('button', { name: 'View license' }));
    expect(screen.getByRole('dialog', { name: 'License' })).toHaveTextContent(
      'GNU GENERAL PUBLIC LICENSE',
    );
    await user.keyboard('{Escape}');
    expect(shortcut).toBeChecked();
  });

  it('returns from uninstall to Manage and clears the destructive data choice', async () => {
    const user = userEvent.setup();
    fixture('setup', 'manage');
    await user.click(
      screen.getByRole('button', { name: 'Uninstall Remove ExoSnap from this computer' }),
    );
    await user.click(screen.getByRole('checkbox', { name: 'Also delete my ExoSnap data' }));
    expect(screen.getByRole('button', { name: 'Uninstall and delete data' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await user.click(
      screen.getByRole('button', { name: 'Uninstall Remove ExoSnap from this computer' }),
    );
    expect(screen.getByRole('checkbox', { name: 'Also delete my ExoSnap data' })).not.toBeChecked();
  });

  it('requires cancellation confirmation while applying, and Escape keeps Setup running', async () => {
    const user = userEvent.setup();
    fixture('setup', 'progress');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('dialog', { name: 'Cancel Setup?' })).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Installing ExoSnap' })).toBeVisible();
  });

  it('does not close or cancel a protected Setup phase', () => {
    fixture('setup', 'protected');
    expect(screen.getByRole('button', { name: 'Close Setup' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('region', { name: 'ExoSnap Setup' }), { key: 'Escape' });
    expect(screen.getByText("Finishing up. This step can't be interrupted.")).toBeVisible();
  });

  it('confirms updater cancellation and keeps installation phases uninterruptible', async () => {
    const user = userEvent.setup();
    const view = fixture('updater', 'download');
    await user.click(screen.getByRole('button', { name: 'Cancel update' }));
    const dialog = screen.getByRole('dialog', { name: 'Cancel this update?' });
    expect(within(dialog).getByRole('button', { name: 'Keep updating' })).toHaveFocus();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel update' }));
    expect(screen.getByRole('status')).toHaveTextContent('Window closed');
    view.unmount();
    fixture('updater', 'progress');
    expect(screen.getByRole('button', { name: 'Close unavailable while updating' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Cancel update' })).not.toBeInTheDocument();
  });

  it.each([
    [
      'red-details',
      'Update verification failed',
      "The installed files didn't match the signed release",
    ],
    ['repair-failed-details', "Repair didn't complete", 'Approve the Windows prompt'],
  ])('initializes %s with its native failure explanation', (scenario, title, detail) => {
    fixture('updater', scenario);
    expect(screen.getByRole('heading', { name: title })).toBeVisible();
    expect(screen.getByRole('dialog')).toHaveTextContent(detail);
  });

  it.each([
    ['updater', 'repair-failed', 'Approve the Windows prompt when you retry the installation.'],
    [
      'updater',
      'unknown',
      "Windows Installer finished, but ExoSnap couldn't verify the installed files.",
    ],
    ['setup', 'failure', 'Windows Installer stopped with error 1603.'],
  ] as const)(
    'keeps %s/%s log consistent with its failure cause',
    async (surface, scenario, cause) => {
      const user = userEvent.setup();
      fixture(surface, scenario);
      await user.click(screen.getByRole('button', { name: 'Details' }));
      const details = screen.getByRole('dialog', { name: 'Details' });
      expect(details).toHaveTextContent(cause);
      await user.click(within(details).getByRole('button', { name: 'Close' }));
      await user.click(screen.getByRole('button', { name: 'Open log' }));
      const log = screen.getByRole('status');
      expect(log).toHaveTextContent('Synthetic log:');
      expect(log).toHaveTextContent(cause);
      if (surface === 'updater') expect(log).not.toHaveTextContent('1603');
    },
  );

  it('requires two distinct Delete actions for a recovery candidate', async () => {
    const user = userEvent.setup();
    fixture('recovery', 'recovery-multi');
    const rows = screen.getAllByRole('region', { name: /Interrupted recording/ });
    expect(rows).toHaveLength(2);
    await user.click(within(rows[0]).getByRole('button', { name: /^Delete / }));
    expect(rows[0]).toBeInTheDocument();
    await user.click(within(rows[0]).getByRole('button', { name: /^Confirm deleting / }));
    expect(screen.getAllByRole('region', { name: /Interrupted recording/ })).toHaveLength(1);
  });

  it('keeps recovery visible while saving and removes a successfully finished candidate', () => {
    vi.useFakeTimers();
    try {
      fixture('recovery', 'recovery');
      fireEvent.click(screen.getByRole('button', { name: /^Finish saving / }));
      expect(screen.getByRole('button', { name: 'Decide later' })).toBeDisabled();
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      expect(screen.getByRole('dialog')).toBeVisible();
      act(() => {
        vi.advanceTimersByTime(2400);
      });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('No interrupted recordings remain');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('crash report consent', () => {
  it('parks focus on the dialog and commits neither remembered choice nor consent on Escape', async () => {
    const user = userEvent.setup();
    let decision: CrashDecision | undefined;
    render(
      <ThemeProvider locale="en">
        <CrashReportOverlay
          scenario="crash-report-expanded"
          onDecision={(value) => {
            decision = value;
          }}
        />
      </ThemeProvider>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(decision).toBeUndefined();
    await user.click(
      screen.getByRole('checkbox', { name: 'Remember this choice for future crashes' }),
    );
    expect(screen.getByRole('checkbox')).not.toBe(
      document.querySelector('.native-overlay-body input'),
    );
    await user.keyboard('{Escape}');
    expect(decision).toEqual({ action: 'dismiss', policy: 'ask' });
  });

  it('commits future-report policy only with an explicit answer and contains keyboard focus', async () => {
    const user = userEvent.setup();
    let decision: CrashDecision | undefined;
    render(
      <ThemeProvider locale="en">
        <CrashReportOverlay
          onDecision={(value) => {
            decision = value;
          }}
        />
      </ThemeProvider>,
    );
    const send = screen.getByRole('button', { name: 'Send report' });
    send.focus();
    await user.keyboard('{Tab}');
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    expect(send).not.toHaveFocus();
    await user.click(
      screen.getByRole('checkbox', { name: 'Remember this choice for future crashes' }),
    );
    await user.click(screen.getByRole('button', { name: "Don't send" }));
    expect(decision).toEqual({ action: 'dont-send', policy: 'never' });
  });
});
