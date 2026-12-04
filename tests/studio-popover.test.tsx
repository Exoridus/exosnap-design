import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ToolbarPopover } from '../src/inspector/ToolbarPopover';

describe('Studio toolbar disclosures', () => {
  it('keeps a wrapped disclosure inside the viewport through resize without moving keyboard focus', () => {
    render(
      <ToolbarPopover label="View settings" caption="View">
        <button type="button">Layers</button>
      </ToolbarPopover>,
    );
    const trigger = screen.getByRole('button', { name: 'View settings' });
    const panel = document.getElementById(trigger.getAttribute('aria-controls')!)!;
    let left = -200;
    const bounds = vi
      .spyOn(panel, 'getBoundingClientRect')
      .mockImplementation(() => new DOMRect(left, 94, 280, 440));
    vi.stubGlobal('innerWidth', 900);
    try {
      trigger.focus();
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });
      expect(panel).toHaveStyle({ transform: 'translateX(208px)' });
      const layers = screen.getByRole('button', { name: 'Layers' });
      expect(layers).toHaveFocus();

      left = 750;
      fireEvent(window, new Event('resize'));
      expect(panel).toHaveStyle({ transform: 'translateX(-138px)' });
      expect(layers).toHaveFocus();

      left = 400;
      fireEvent(window, new Event('resize'));
      expect(panel.style.transform).toBe('');
      expect(layers).toHaveFocus();
      fireEvent.keyDown(layers, { key: 'Escape' });
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    } finally {
      bounds.mockRestore();
      vi.unstubAllGlobals();
    }
  });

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
