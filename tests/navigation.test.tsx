import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Tabs } from '../src/components';

function Navigation() {
  const [page, setPage] = useState('record');
  return (
    <Tabs
      value={page}
      onChange={setPage}
      options={[
        { value: 'record', label: 'Record' },
        { value: 'edit', label: 'Edit' },
        { value: 'settings', label: 'Settings' },
      ]}
    />
  );
}
describe('native navigation focus', () => {
  it('arrows move focus without navigating; Space activates the focused destination', async () => {
    const user = userEvent.setup();
    render(<Navigation />);
    const record = screen.getByRole('button', { name: 'Record' });
    const edit = screen.getByRole('button', { name: 'Edit' });
    record.focus();
    await user.keyboard('{ArrowRight}');
    expect(edit).toHaveFocus();
    expect(record).toHaveAttribute('aria-current', 'page');
    expect(edit).not.toHaveAttribute('aria-current');
    await user.keyboard(' ');
    expect(edit).toHaveAttribute('aria-current', 'page');
    expect(record).not.toHaveAttribute('aria-current');
  });
  it('wraps keyboard focus and keeps a single accessible name for each destination', async () => {
    const user = userEvent.setup();
    render(<Navigation />);
    const record = screen.getByRole('button', { name: 'Record' });
    const settings = screen.getByRole('button', { name: 'Settings' });
    record.focus();
    await user.keyboard('{ArrowLeft}');
    expect(settings).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(record).toHaveFocus();
    expect(screen.getAllByRole('button')).toHaveLength(3);
    expect(record).toHaveAccessibleName('Record');
  });
});
