import { Button, Select, SettingRow } from './index';
import { Editable } from '../inspector/Editable';

export interface VisualSettingContext {
  id: string;
  sourceId: string;
  itemId: string;
  editRevision: number;
  action: string;
  label: string;
  enabled?: boolean;
}
export type VisualSettingsRow =
  | (VisualSettingContext & {
      kind: 'select';
      value: string | number;
      choices: readonly { value: string | number; label: string }[];
    })
  | (VisualSettingContext & { kind: 'action'; runtime?: boolean });

/** VisualSettingsForm.qml dispatches typed source/item/revision context without owning values. */
export function VisualSettingsForm({
  rows,
  onSelect,
  onAction,
  idPrefix = 'visual-settings',
}: {
  rows: readonly VisualSettingsRow[];
  onSelect: (row: Extract<VisualSettingsRow, { kind: 'select' }>, value: string | number) => void;
  onAction: (row: Extract<VisualSettingsRow, { kind: 'action' }>) => void;
  idPrefix?: string;
}) {
  return (
    <div className="visual-settings-form">
      {rows.map((row) => (
        <Editable
          key={row.id}
          id={`${idPrefix}.${row.id}`}
          name={row.label}
          source="app/quick/ExoSnap/Quick/VisualSettingsForm.qml"
        >
          {row.kind === 'action' ? (
            <Button disabled={row.enabled === false} onClick={() => onAction(row)}>
              {row.label}
            </Button>
          ) : (
            <SettingRow label={row.label} disabled={row.enabled === false}>
              <Select
                label={row.label}
                value={String(row.value)}
                disabled={row.enabled === false}
                options={row.choices.map((choice) => ({
                  value: String(choice.value),
                  label: choice.label,
                }))}
                onChange={(value) => {
                  const choice = row.choices.find((item) => String(item.value) === value);
                  if (choice) onSelect(row, choice.value);
                }}
              />
            </SettingRow>
          )}
        </Editable>
      ))}
    </div>
  );
}
