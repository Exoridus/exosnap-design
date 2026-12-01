import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, Dialog, Menu } from '../src/components';
import { ThemeProvider, tokens } from '../src/tokens/theme';
import { Workbench } from '../src/workflows/Workbench';

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => vi.restoreAllMocks());

function actions(onClick = () => {}) {
  return [
    { label: 'Mute track', onClick },
    { label: 'Unavailable action', disabled: true, onClick },
    { label: 'Solo track', onClick },
    { label: 'Lock track', onClick },
  ];
}

describe('shared menu keyboard and overflow behavior', () => {
  it('waits for the popup to be visible before moving focus into it', async () => {
    const nativeFocus = HTMLElement.prototype.focus;
    vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
      this: HTMLElement,
      options?: FocusOptions,
    ) {
      // Browsers reject focus on visibility:hidden descendants; JSDOM does not.
      if (this.closest<HTMLElement>('.exo-menu-items')?.style.visibility === 'hidden') return;
      nativeFocus.call(this, options);
    });
    const user = userEvent.setup();
    render(<Menu label="Track actions" items={actions()} />);
    screen.getByRole('button', { name: 'Track actions' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Mute track' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Lock track' })).toHaveFocus();
    fireEvent.resize(window);
    expect(screen.getByRole('menuitem', { name: 'Lock track' })).toHaveFocus();
  });

  it('escapes a clipping ancestor while retaining current appearance and accent', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ThemeProvider theme="light" accent="violet" locale="en">
        <div data-testid="clipped-track" style={{ height: 30, overflow: 'hidden' }}>
          <Menu label="Track actions" items={actions()} />
        </div>
      </ThemeProvider>,
    );
    await user.click(screen.getByLabelText('Track actions', { selector: 'summary,button' }));
    let menu = screen.getByRole('menu', { name: 'Track actions' });
    expect(screen.getByTestId('clipped-track')).not.toContainElement(menu);
    expect(menu.closest('.exo-theme')).toHaveAttribute('data-theme', 'light');
    expect(menu.closest('.exo-theme')).toHaveStyle({ '--exo-accent': tokens.accents.violet.light });
    rerender(
      <ThemeProvider theme="dark" accent="aqua" locale="de">
        <div data-testid="clipped-track" style={{ height: 30, overflow: 'hidden' }}>
          <Menu label="Track actions" items={actions()} />
        </div>
      </ThemeProvider>,
    );
    menu = screen.getByRole('menu', { name: 'Track actions' });
    expect(menu.closest('.exo-theme')).toHaveAttribute('data-theme', 'dark');
    expect(menu.closest('.exo-theme')).toHaveAttribute('lang', 'de');
    expect(menu.closest('.exo-theme')).toHaveStyle({ '--exo-accent': tokens.accents.aqua.dark });
  });

  it('enters with arrows, skips unavailable items, wraps, and returns focus on Escape', async () => {
    const user = userEvent.setup();
    render(<Menu label="Track actions" items={actions()} />);
    const trigger = screen.getByLabelText('Track actions', { selector: 'summary,button' });
    expect(trigger).not.toHaveAttribute('aria-controls');
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(document.getElementById(trigger.getAttribute('aria-controls')!)).toBe(
      screen.getByRole('menu'),
    );
    expect(screen.getByRole('menuitem', { name: 'Mute track' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Solo track' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Lock track' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Mute track' })).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'Lock track' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).not.toHaveAttribute('aria-controls');
    expect(trigger).toHaveFocus();
  });

  it('contains Escape within a menu nested in a dialog', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Dialog open title="Track options" onClose={onClose}>
        <Menu label="Track actions" items={actions()} />
      </Dialog>,
    );
    await user.click(screen.getByLabelText('Track actions', { selector: 'summary,button' }));
    const item = screen.getByRole('menuitem', { name: 'Mute track' });
    expect(screen.getByRole('dialog', { name: 'Track options' })).toHaveAttribute(
      'aria-owns',
      screen.getByRole('menu').id,
    );
    item.focus();
    fireEvent.keyDown(item, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Track options' })).toBeVisible();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('anchors a half-scale menu above a low trigger and inside the native viewport', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.classList.contains('exo-menu-trigger')
        ? 30
        : this.classList.contains('exo-menu-items')
          ? 200
          : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.classList.contains('exo-menu-items') ? 120 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.classList.contains('exo-menu-trigger')) return new DOMRect(480, 430, 15, 15);
      if (this.dataset.testid === 'desktop-viewport') return new DOMRect(100, 100, 400, 350);
      return new DOMRect();
    });
    const user = userEvent.setup();
    render(
      <div data-testid="desktop-viewport">
        <Menu label="Track actions" items={actions()} />
      </div>,
    );
    await user.click(screen.getByRole('button', { name: 'Track actions' }));
    expect(screen.getByRole('menu')).toHaveStyle({
      position: 'fixed',
      left: '395px',
      top: '368px',
      transform: 'scale(0.5)',
    });
  });

  it('restores the visible trigger before an action opens a dialog', async () => {
    const user = userEvent.setup();
    function MenuDialog() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Menu
            label="Preset actions"
            items={[{ label: 'Rename preset', onClick: () => setOpen(true) }]}
          />
          <Dialog open={open} title="Rename" onClose={() => setOpen(false)}>
            <Button onClick={() => setOpen(false)}>Done</Button>
          </Dialog>
        </>
      );
    }
    render(<MenuDialog />);
    const trigger = screen.getByLabelText('Preset actions', { selector: 'summary,button' });
    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: 'Rename preset' }));
    expect(screen.getByRole('dialog', { name: 'Rename' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('leaves the menu with Tab and closes it without consuming the next control', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Menu label="Track actions" items={actions()} />
        <Button>Next control</Button>
      </>,
    );
    await user.click(screen.getByLabelText('Track actions', { selector: 'summary,button' }));
    screen.getByRole('menuitem', { name: 'Mute track' }).focus();
    await user.tab();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next control' })).toHaveFocus();
  });

  it('retains a product menu through workspace review and export controls without changing ordinary dismissal', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <Workbench storyId="components-menu--workspace-boundary" globals={{ locale: 'en' }}>
        <Menu label="Track actions" items={actions(onAction)} />
        <Button>Outside product control</Button>
      </Workbench>,
    );
    const trigger = screen.getByRole('button', { name: 'Track actions' });
    await user.click(trigger);
    const menu = screen.getByRole('menu', { name: 'Track actions' });
    await user.click(screen.getByRole('button', { name: 'View settings' }));
    expect(menu).toBeVisible();
    await user.selectOptions(screen.getByLabelText('Studio theme'), 'light');
    expect(menu.closest('.exo-theme')).toHaveAttribute('data-theme', 'light');
    await user.selectOptions(screen.getByLabelText('Studio locale'), 'de');
    expect(menu.closest('.exo-theme')).toHaveAttribute('lang', 'de');
    await user.keyboard('{Escape}');
    expect(menu).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Export options' }));
    expect(screen.getByRole('button', { name: 'Export PNG' })).toBeVisible();
    expect(menu).toBeVisible();
    await user.keyboard('{Escape}');
    expect(menu).toBeVisible();

    await user.click(screen.getByRole('menuitem', { name: 'Mute track' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(menu).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Outside product control' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Outside product control' })).toHaveFocus();
  });
});
