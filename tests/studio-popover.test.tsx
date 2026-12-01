import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ToolbarPopover } from '../src/inspector/ToolbarPopover';

describe('Studio toolbar disclosures', () => {
  it('opens export actions from the keyboard, skips disabled items and restores focus', () => {
    render(
      <ToolbarPopover label="Export options" caption="Export" closeOnAction>
        <button type="button">Document</button>
        <button type="button" disabled>
          Unavailable
        </button>
        <button type="button">Screenshot</button>
      </ToolbarPopover>,
    );
    const trigger = screen.getByRole('button', { name: 'Export options' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('button', { name: 'Document' })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(screen.getByRole('button', { name: 'Screenshot' })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(screen.getByRole('button', { name: 'Document' })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps form keys local and lets Tab leave a settings disclosure', () => {
    render(
      <>
        <ToolbarPopover label="View settings" caption="View">
          <label>
            Zoom
            <select defaultValue="fit">
              <option>fit</option>
              <option>100</option>
            </select>
          </label>
          <button type="button">Layers</button>
        </ToolbarPopover>
        <button type="button">Next action</button>
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'View settings' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const select = screen.getByLabelText('Zoom');
    expect(select).toHaveFocus();
    expect(fireEvent.keyDown(select, { key: 'ArrowDown' })).toBe(true);
    expect(select).toHaveFocus();
    fireEvent.blur(select, { relatedTarget: screen.getByRole('button', { name: 'Next action' }) });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});
