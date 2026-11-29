import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Button,
  ConfirmDialog,
  Dialog,
  RidgeScene,
  SearchField,
  SegmentedControl,
  Slider,
  Switch,
  Tabs,
  TestCard,
  TextField,
} from '../src/components';
import { ThemeProvider, tokens, type DesignGlobals } from '../src/tokens/theme';

function FormDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('Example');
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open form</Button>
      <Dialog open={open} title="Preset details" onClose={() => setOpen(false)}>
        <TextField label="Name" value={name} onChange={setName} />
        <label>
          Notes
          <textarea aria-label="Notes" />
        </label>
        <a href="#help">Preset help</a>
        <button hidden>Hidden action</button>
        <button disabled>Unavailable action</button>
      </Dialog>
      <Button>Outside action</Button>
    </>
  );
}

function Segments({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <Button>Before group</Button>
      <SegmentedControl
        label="Severity"
        value={value}
        onChange={setValue}
        options={[
          { value: 'all', label: 'All' },
          { value: 'info', label: 'Info' },
          { value: 'issues', label: 'Issues' },
        ]}
      />
      <Button>After group</Button>
    </>
  );
}

function LocalizedControls() {
  const [query, setQuery] = useState('Ridge');
  const [value, setValue] = useState('record');
  return (
    <>
      <SearchField label="Search" value={query} onChange={setQuery} />
      <Switch checked={false} onChange={() => {}} />
      <Tabs
        value={value}
        options={[
          { value: 'record', label: 'Record' },
          { value: 'edit', label: 'Edit' },
        ]}
        onChange={setValue}
      />
    </>
  );
}

describe('shared component keyboard contracts', () => {
  it('includes textareas and links in dialog focus order, wraps both directions, then restores the invoker', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <FormDialog />
      </ThemeProvider>,
    );
    const invoker = screen.getByRole('button', { name: 'Open form' });
    await user.click(invoker);
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveFocus();
    await user.tab();
    const help = screen.getByRole('link', { name: 'Preset help' });
    expect(help).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(help).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(invoker).toHaveFocus();
  });

  it('starts a native-style confirmation on Cancel, so Enter does not perform the action', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <ConfirmDialog open title="Delete preset" onConfirm={onConfirm} onClose={onClose}>
          This removes the local preset.
        </ConfirmDialog>
      </ThemeProvider>,
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('provides a single entry when no segment is selected and supports all native arrow directions', async () => {
    const user = userEvent.setup();
    render(<Segments />);
    screen.getByRole('button', { name: 'Before group' }).focus();
    await user.tab();
    expect(screen.getByRole('radio', { name: 'All' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Info' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Info' })).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('radio', { name: 'All' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Issues' })).toHaveFocus();
    await user.keyboard('{Home}{End}');
    expect(screen.getByRole('radio', { name: 'Issues' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After group' })).toHaveFocus();
  });

  it('clears search and returns focus to the input without losing its accessible name', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider locale="en">
        <LocalizedControls />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    const search = screen.getByRole('searchbox', { name: 'Search' });
    expect(search).toHaveValue('');
    expect(search).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  });

  it('keeps disabled switch and range controls inactive and outside the Tab sequence', async () => {
    const onSwitch = vi.fn();
    const onSlider = vi.fn();
    const user = userEvent.setup();
    render(
      <>
        <Button>Before</Button>
        <Switch label="Locked microphone" checked disabled onChange={onSwitch} />
        <Slider label="Locked gain" min={-60} max={6} value={-12} disabled onChange={onSlider} />
        <Button>After</Button>
      </>,
    );
    await user.click(screen.getByRole('switch', { name: 'Locked microphone' }));
    expect(onSwitch).not.toHaveBeenCalled();
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('slider')).toBeDisabled();
    screen.getByRole('button', { name: 'Before' }).focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    expect(onSlider).not.toHaveBeenCalled();
  });

  it('propagates theme and locale while retaining controlled state and navigation semantics', async () => {
    const user = userEvent.setup();
    const tree = (props: DesignGlobals) => (
      <ThemeProvider {...props}>
        <LocalizedControls />
      </ThemeProvider>
    );
    const { rerender } = render(tree({ theme: 'dark', accent: 'aqua', locale: 'en' }));
    expect(screen.getByRole('switch', { name: 'Toggle' })).toBeVisible();
    const edit = screen.getByRole('button', { name: 'Edit' });
    edit.focus();
    await user.keyboard('{Enter}');
    expect(edit).toHaveAttribute('aria-current', 'page');
    rerender(tree({ theme: 'light', accent: 'violet', locale: 'de' }));
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('Ridge');
    expect(screen.getByRole('button', { name: 'Suche löschen' })).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Umschalten' })).toBeVisible();
    expect(screen.getByRole('navigation', { name: 'Seitennavigation' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Edit' })).toHaveAttribute('aria-current', 'page');
    expect(edit.closest('.exo-theme')).toHaveAttribute('data-theme', 'light');
    expect(edit.closest('.exo-theme')).toHaveStyle({ '--exo-accent': tokens.accents.violet.light });
  });

  it('exposes the test card as an image and keeps incidental HUD text out of thumbnails', () => {
    const { rerender } = render(
      <ThemeProvider locale="en">
        <TestCard />
        <RidgeScene thumbnail />
      </ThemeProvider>,
    );
    expect(
      screen.getByRole('img', { name: 'Synthetic 1920 by 1080 color test card' }),
    ).toBeVisible();
    expect(screen.queryByText('SCORE 2777')).not.toBeInTheDocument();
    rerender(
      <ThemeProvider locale="en">
        <RidgeScene />
      </ThemeProvider>,
    );
    expect(screen.getByText('SCORE 2777')).toBeVisible();
  });
});
