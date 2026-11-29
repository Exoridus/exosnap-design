import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Button } from './index';
import {
  GamepadOverlayControls,
  GamepadOverlaySettingsPanel,
  type GamepadOverlayControlsProps,
} from './GamepadOverlayControls';
import { SceneItemContextMenu, type SceneItemMenuTarget } from './SceneItemContextMenu';
import {
  createGamepadOverlayState,
  gamepadDeviceMenuEntries,
  gamepadMenuTarget,
  gamepadOverlayReducer,
  gamepadTarget,
} from '../mocks/gamepadOverlay';

const onSceneCommand = fn().mockName('Scene command');

const meta = {
  title: 'Components/Gamepad overlay controls',
  component: GamepadOverlayControls,
  tags: ['autodocs'],
  args: {
    state: createGamepadOverlayState(),
    showButton: true,
    open: false,
    onRequest: fn(),
    onOpenChange: fn(),
  },
  argTypes: {
    state: { control: 'object' },
    open: { control: 'boolean' },
    showButton: { control: 'boolean' },
    anchor: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Released GamepadOverlayControls.qml options and the gamepad source schema: enable, Input device, View, Layout, runtime Retry, opacity, and source status. Source/item/runtime/revision/scope are carried with each action. The 20 native artwork names are settings choices; this component does not import or render controller artwork. Device identities, connectivity, capabilities, and Retry transitions are deterministic synthetic fixtures.',
      },
    },
    layout: 'padded',
  },
  render: function Playground(args: GamepadOverlayControlsProps) {
    const [, updateArgs] = useArgs<GamepadOverlayControlsProps>();
    return (
      <div
        style={{
          height: 460,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'flex-end',
          maxWidth: 600,
        }}
      >
        <GamepadOverlayControls
          {...args}
          onRequest={(request) => {
            args.onRequest(request);
            updateArgs({ state: gamepadOverlayReducer(args.state, request) });
          }}
          onOpenChange={(open) => {
            args.onOpenChange?.(open);
            updateArgs({ open });
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof GamepadOverlayControls>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {};
export const OptionsOpen: Story = { args: { open: true } };
export const DisabledOverlay: Story = {
  args: { state: createGamepadOverlayState('disabled'), open: true },
};
export const Disconnected: Story = {
  args: { state: createGamepadOverlayState('disconnected'), open: true },
};
export const WaitingForController: Story = {
  args: { state: createGamepadOverlayState('waiting'), open: true },
};
export const InputUnavailable: Story = {
  args: { state: createGamepadOverlayState('input-unavailable'), open: true },
};
export const Unsupported3D: Story = {
  args: { state: createGamepadOverlayState('unsupported-3d'), open: true },
};
export const Preparing3D: Story = {
  args: { state: createGamepadOverlayState('preparing-3d'), open: true },
};
export const Retry3D: Story = {
  args: { state: createGamepadOverlayState('unavailable-3d'), open: true },
};
export const WaitingFor3DOutput: Story = {
  args: { state: createGamepadOverlayState('waiting-output'), open: true },
};
export const SessionOnlyDevice: Story = {
  args: { state: createGamepadOverlayState('session-only'), open: true },
};
export const Locked: Story = { args: { state: createGamepadOverlayState('locked'), open: true } };
export const NoRuntime: Story = {
  args: { state: createGamepadOverlayState('no-runtime'), open: true },
};
export const ActiveRecording: Story = {
  args: { state: createGamepadOverlayState('connected', true), open: true },
};
export const Panel: Story = {
  render: function PanelStory(args) {
    const [, updateArgs] = useArgs<GamepadOverlayControlsProps>();
    return (
      <div
        style={{
          width: 340,
          padding: 12,
          background: 'var(--exo-surface)',
          border: '1px solid var(--exo-line-strong)',
          borderRadius: 8,
        }}
      >
        <GamepadOverlaySettingsPanel
          state={args.state}
          onRequest={(request) => {
            args.onRequest(request);
            updateArgs({ state: gamepadOverlayReducer(args.state, request) });
          }}
        />
      </div>
    );
  },
};
export const SourceContextMenu: Story = {
  render: function SourceContextStory(args) {
    const [, updateArgs] = useArgs<GamepadOverlayControlsProps>();
    const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);
    const [captured, setCaptured] = useState<SceneItemMenuTarget | null>(null);
    const [command, setCommand] = useState('');
    const entries = gamepadDeviceMenuEntries(args.state);
    return (
      <div style={{ minHeight: 350, display: 'grid', alignContent: 'start', gap: 12 }}>
        <p>
          Input device is the released source-owned context entry. The shared scene menu also owns
          stacking, recording visibility, and removal.
        </p>
        <div ref={setAnchor}>
          <Button
            onClick={() => {
              setCaptured(gamepadMenuTarget(args.state));
              setCommand('');
            }}
          >
            Controller scene menu
          </Button>
        </div>
        {captured && (
          <SceneItemContextMenu
            open
            target={captured}
            currentTarget={args.state}
            entries={entries}
            anchor={anchor?.querySelector('button')}
            onClose={() => setCaptured(null)}
            onCommand={(target, value) => {
              onSceneCommand({ target, command: value });
              setCommand(`Fixture scene command: ${value}`);
              if (value === 'hide' || value === 'show')
                updateArgs({ state: { ...args.state, outputVisible: value === 'show' } });
            }}
            onChoice={(_entry, value) => {
              const request = {
                type: 'select' as const,
                target: { ...gamepadTarget(args.state), ...captured },
                action: 'select-device' as const,
                value,
              };
              args.onRequest(request);
              const next = gamepadOverlayReducer(args.state, request);
              updateArgs({ state: next });
              return next !== args.state;
            }}
          />
        )}
        {command && <p role="status">{command}</p>}
      </div>
    );
  },
};
