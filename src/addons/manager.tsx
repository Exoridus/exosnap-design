import React, { useEffect, useState } from 'react';
import { addons, types, useChannel } from 'storybook/manager-api';
import { AddonPanel } from 'storybook/internal/components';
import { INSPECTOR_ACTION, INSPECTOR_STATE, type InspectorState } from './events';
function InspectorPanel({ active }: { active?: boolean }) {
  const [state, setState] = useState<InspectorState | null>(null);
  const emit = useChannel({ [INSPECTOR_STATE]: (value: InspectorState) => setState(value) });
  useEffect(() => {
    if (active) emit(INSPECTOR_ACTION, { type: 'request' });
  }, [active, emit]);
  const selected = state?.layers.find((layer) => layer.id === state.selected);
  return (
    <AddonPanel active={!!active}>
      <div style={{ padding: 20, maxWidth: 900, fontSize: 13, lineHeight: 1.6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <strong>ExoSnap Inspector</strong>
          <button
            type="button"
            onClick={() => emit(INSPECTOR_ACTION, { type: 'edit', enabled: !state?.enabled })}
          >
            {state?.enabled ? 'Return to preview' : 'Edit this design'}
          </button>
          <button type="button" onClick={() => emit(INSPECTOR_ACTION, { type: 'undo' })}>
            Undo
          </button>
          <button type="button" onClick={() => emit(INSPECTOR_ACTION, { type: 'redo' })}>
            Redo
          </button>
          <span>{state?.changes ?? 0} changed elements</span>
        </div>
        {state ? (
          <>
            <label>
              Selected layer{' '}
              <select
                aria-label="Inspector selected layer"
                value={state.selected ?? ''}
                onChange={(event) =>
                  emit(INSPECTOR_ACTION, { type: 'select', id: event.target.value })
                }
              >
                <option value="">Choose an element…</option>
                {state.layers.map((layer) => (
                  <option key={layer.id} value={layer.id}>
                    {layer.name} · {layer.id}
                  </option>
                ))}
              </select>
            </label>
            {selected && (
              <div style={{ marginTop: 12 }}>
                <strong>{selected.name}</strong>
                <div>
                  Stable ID: <code>{selected.id}</code>
                </div>
                <div>
                  QML source: <code>{selected.source ?? 'Not mapped'}</code>
                </div>
                <div>
                  Layout: {selected.layout ?? 'flow'}
                  {selected.container ? ' · Accepts added components' : ''}
                </div>
              </div>
            )}
            <p>
              Use the canvas inspector to change layout, spacing, typography and tokens. Save named
              experiments or export source-oriented JSON/CSS from the authoring toolbar.
            </p>
          </>
        ) : (
          <p>Open an ExoSnap window story to connect the authoring canvas.</p>
        )}
      </div>
    </AddonPanel>
  );
}
addons.register('exosnap/inspector', () => {
  addons.add('exosnap/inspector/panel', {
    type: types.PANEL,
    title: 'ExoSnap Inspector',
    render: ({ active }) => <InspectorPanel active={active} />,
  });
});
