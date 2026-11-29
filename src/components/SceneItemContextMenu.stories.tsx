import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { Icon } from './index';
import { useText } from '../locales';
import { SceneItemContextMenu, type SceneItemMenuTarget } from './SceneItemContextMenu';

function SceneMenuFixture({ locked = false }: { locked?: boolean }) {
  const text = useText();
  const initial: SceneItemMenuTarget = {
    sourceId: 'fixture-camera',
    itemId: 'fixture-camera-item',
    runtime: '7',
    editRevision: '1',
    editable: !locked,
    canBringToFront: false,
    canSendToBack: true,
    outputVisible: true,
  };
  const [current, setCurrent] = useState<SceneItemMenuTarget | null>(initial);
  const [captured, setCaptured] = useState(initial);
  const [open, setOpen] = useState(false);
  const [point, setPoint] = useState<{ x: number; y: number }>();
  const [choice, setChoice] = useState('automatic');
  const [outcome, setOutcome] = useState('');
  const anchor = useRef<HTMLButtonElement>(null);
  const openMenu = (at?: { x: number; y: number }) => {
    if (!current) return;
    setCaptured({ ...current });
    setPoint(at);
    setOpen(true);
  };
  return (
    <div>
      <p style={{ color: 'var(--exo-text-muted)', fontSize: 12, marginBottom: 12 }}>
        Synthetic camera scene item · source choices and host commands use captured identity and
        revision.
      </p>
      <div
        data-testid="desktop-viewport"
        style={{
          position: 'relative',
          width: 560,
          maxWidth: '100%',
          height: 320,
          padding: 20,
          background: 'var(--exo-background)',
          border: '1px solid var(--exo-line)',
          borderRadius: 8,
        }}
      >
        <button
          type="button"
          className="exo-button"
          ref={anchor}
          disabled={!current}
          onClick={() => openMenu()}
          onContextMenu={(event) => {
            event.preventDefault();
            openMenu({ x: event.clientX, y: event.clientY });
          }}
        >
          <Icon name="webcam" />
          {current
            ? text('Webcam-Steuerung öffnen', 'Open webcam controls')
            : text('Szenenelement entfernt', 'Scene item removed')}
        </button>
        {current && (
          <div
            style={{
              marginTop: 20,
              width: 210,
              height: 118,
              border: '1px solid var(--exo-line-strong)',
              borderRadius: 8,
              display: 'grid',
              placeItems: 'center',
              background: 'var(--exo-surface-raised)',
              opacity: current.outputVisible ? 1 : 0.4,
            }}
          >
            <Icon name="webcam" size={36} />
          </div>
        )}
        <SceneItemContextMenu
          open={open}
          target={captured}
          currentTarget={current}
          anchor={anchor.current}
          point={point}
          entries={[
            {
              ...captured,
              action: 'device',
              label: text('Eingabegerät', 'Input device'),
              value: choice,
              valueLabel: choice === 'automatic' ? text('Automatisch', 'Automatic') : 'Camera',
              enabled: !locked,
              choices: [
                { value: 'automatic', label: text('Automatisch', 'Automatic') },
                { value: 'camera', label: 'Camera' },
                {
                  value: 'unavailable',
                  label: text('Nicht verfügbare Kamera', 'Unavailable camera'),
                  selectable: false,
                },
              ],
            },
          ]}
          onClose={() => setOpen(false)}
          onChoice={(_, value) => {
            setChoice(value);
            setOutcome(`Device choice: ${value}`);
          }}
          onCommand={(_, command) => {
            setOutcome(`Host command: ${command}`);
            if (command === 'remove') setCurrent(null);
            else
              setCurrent((old) =>
                old
                  ? {
                      ...old,
                      editRevision: String(Number(old.editRevision) + 1),
                      outputVisible:
                        command === 'hide' ? false : command === 'show' ? true : old.outputVisible,
                      canBringToFront:
                        command === 'back'
                          ? true
                          : command === 'front'
                            ? false
                            : old.canBringToFront,
                      canSendToBack:
                        command === 'front' ? true : command === 'back' ? false : old.canSendToBack,
                    }
                  : old,
              );
          }}
          onRejected={() => setOutcome('Stale menu request rejected.')}
        />
        <output style={{ display: 'block', marginTop: 16, fontSize: 12 }}>{outcome}</output>
      </div>
    </div>
  );
}
const meta = {
  title: 'Patterns/Scene item menu',
  component: SceneMenuFixture,
  args: { locked: false },
  parameters: {
    docs: {
      description: {
        component:
          'Released SceneItemContextMenu.qml and SettingsAdapter captured source/item/runtime/edit-revision contract. Registered source choices appear first, followed by Bring to front, Send to back, visibility and Remove. Source configuration ownership stays with the caller.',
      },
    },
  },
} satisfies Meta<typeof SceneMenuFixture>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {};
export const Locked: Story = { args: { locked: true } };
