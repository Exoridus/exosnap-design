import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VisualSettingsForm, type VisualSettingsRow } from '../src/components/VisualSettingsForm';

describe('native source-driven visual form', () => {
  it('preserves typed choices and stale-revision context for the owning source controller', async () => {
    const onSelect = vi.fn(),
      onAction = vi.fn(),
      user = userEvent.setup();
    const rows: VisualSettingsRow[] = [
      {
        id: 'rate',
        sourceId: 'camera-1',
        itemId: 'scene-camera',
        editRevision: 7,
        action: 'rate',
        label: 'Frame rate',
        kind: 'select',
        value: 30,
        choices: [
          { value: 30, label: '30 fps' },
          { value: 60, label: '60 fps' },
        ],
      },
      {
        id: 'properties',
        sourceId: 'camera-1',
        itemId: 'scene-camera',
        editRevision: 7,
        action: 'open-driver',
        label: 'Camera properties',
        kind: 'action',
        enabled: false,
      },
    ];
    render(<VisualSettingsForm rows={rows} onSelect={onSelect} onAction={onAction} />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Frame rate' }), '60');
    expect(onSelect).toHaveBeenCalledWith(rows[0], 60);
    expect(screen.getByRole('button', { name: 'Camera properties' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Camera properties' }));
    expect(onAction).not.toHaveBeenCalled();
  });
});
