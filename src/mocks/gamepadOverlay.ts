import type {
  SceneItemIdentity,
  SceneItemMenuEntry,
  SceneItemMenuTarget,
} from '../components/SceneItemContextMenu';

/** Source-owned values from BuiltinVisualSettings.cpp and GamepadOverlaySettings.h. */
export const gamepadLayoutChoices = [
  { value: 'auto', label: 'Automatic layout' },
  { value: 'dualsense', label: 'PlayStation 5 DualSense' },
  { value: 'xbox_series', label: 'Xbox Series' },
  { value: 'generic', label: 'Generic dual-stick' },
  { value: 'dualshock4', label: 'PlayStation 4 DualShock 4' },
  { value: 'xbox_one', label: 'Xbox One' },
  { value: 'switch_pro', label: 'Switch Pro' },
  { value: 'joycon_grip', label: 'Joy-Cons in grip' },
  { value: 'joycon_pair', label: 'Separate Joy-Cons' },
  { value: 'joycon_left', label: 'Joy-Con L' },
  { value: 'joycon_right', label: 'Joy-Con R' },
  { value: 'joycon_left_horizontal', label: 'Joy-Con L (horizontal)' },
  { value: 'joycon_right_horizontal', label: 'Joy-Con R (horizontal)' },
  { value: 'steam_controller', label: 'Steam Controller (2015)' },
  { value: 'steam_deck_full', label: 'Steam Deck (full)' },
  { value: 'steam_deck_compact', label: 'Steam Deck (compact)' },
  { value: 'steam_controller_2026', label: 'Steam Controller (2026, generic artwork)' },
  { value: 'xbox_360', label: 'Xbox 360' },
  { value: 'gamecube', label: 'GameCube' },
  { value: 'dualsense_edge', label: 'PlayStation 5 DualSense Edge' },
  { value: 'xbox_elite', label: 'Xbox Elite' },
] as const;
export type GamepadLayout = (typeof gamepadLayoutChoices)[number]['value'];
export type GamepadView = '2d' | '3d-normal' | '3d-ghost';
export type GamepadSelectAction = 'select-device' | 'select-view' | 'select-layout';
export interface GamepadChoice {
  value: string;
  label: string;
  selectable?: boolean;
  reason?: string;
}
export interface GamepadDeviceChoice extends GamepadChoice {
  connected: boolean;
  /** Capability supplied by the source adapter, never inferred from the artwork choice. */
  native3D: boolean;
  sessionOnly?: boolean;
}
export interface GamepadTarget extends SceneItemIdentity {
  recordScope: boolean;
}
export interface GamepadOverlayState extends GamepadTarget {
  scope: 'active' | 'editable';
  editable: boolean;
  enabled: boolean;
  opacity: number;
  outputVisible: boolean;
  canBringToFront: boolean;
  canSendToBack: boolean;
  settings: { device: string; view: GamepadView; layout: GamepadLayout };
  /** A runtime-only device choice; it must never replace settings.device. */
  sessionDevice: string | null;
  devices: readonly GamepadDeviceChoice[];
  automaticDevice: string | null;
  input: 'ready' | 'preparing' | 'unavailable';
  inputError: string;
  nativeView: 'ready' | 'preparing' | 'unavailable' | 'waiting-output';
  retryCount: number;
}
export type GamepadOverlayRequest =
  | { type: 'enabled'; target: GamepadTarget; value: boolean }
  | { type: 'opacity'; target: GamepadTarget; value: number }
  | { type: 'select'; target: GamepadTarget; action: GamepadSelectAction; value: string }
  | { type: 'retry'; target: GamepadTarget };

export const gamepadDeviceIds = {
  supported: 'a'.repeat(64),
  generic: 'b'.repeat(64),
  session: 'c'.repeat(64),
  disconnected: 'd'.repeat(64),
} as const;
export type GamepadFixture =
  | 'connected'
  | 'disabled'
  | 'disconnected'
  | 'waiting'
  | 'preparing'
  | 'input-unavailable'
  | 'unsupported-3d'
  | 'preparing-3d'
  | 'unavailable-3d'
  | 'waiting-output'
  | 'session-only'
  | 'locked'
  | 'no-runtime';

/** Deterministic source snapshots; these do not enumerate or access real controllers. */
export function createGamepadOverlayState(
  fixture: GamepadFixture = 'connected',
  recordScope = false,
): GamepadOverlayState {
  const state: GamepadOverlayState = {
    sourceId: recordScope
      ? '203d7771-2134-4406-b59e-40a7bc57bb10'
      : 'a4c27771-2134-4406-b59e-40a7bc57bb10',
    itemId: recordScope
      ? '203d7771-2134-4406-b59e-40a7bc57bb11'
      : 'a4c27771-2134-4406-b59e-40a7bc57bb11',
    runtime: recordScope ? '8' : '7',
    editRevision: recordScope ? 'record:4' : '12',
    recordScope,
    scope: recordScope ? 'active' : 'editable',
    editable: true,
    enabled: true,
    opacity: 1,
    outputVisible: true,
    canBringToFront: true,
    canSendToBack: false,
    settings: { device: '', view: '2d', layout: 'auto' },
    sessionDevice: null,
    automaticDevice: gamepadDeviceIds.supported,
    devices: [
      { value: '', label: 'Automatic', connected: false, native3D: false },
      {
        value: gamepadDeviceIds.supported,
        label: 'DualSense (aaaaaa) · P1',
        connected: true,
        native3D: true,
      },
      {
        value: gamepadDeviceIds.generic,
        label: 'Generic controller (bbbbbb) · P2',
        connected: true,
        native3D: false,
      },
      {
        value: gamepadDeviceIds.session,
        label: 'DualSense (cccccc, this session only) · P3',
        connected: true,
        native3D: true,
        sessionOnly: true,
      },
    ],
    input: 'ready',
    inputError: '',
    nativeView: 'ready',
    retryCount: 0,
  };
  if (fixture === 'disabled') state.enabled = false;
  if (fixture === 'locked') state.editable = false;
  if (fixture === 'no-runtime') state.runtime = '0';
  if (fixture === 'waiting') {
    state.automaticDevice = null;
    state.devices = state.devices.slice(0, 1);
  }
  if (fixture === 'disconnected') {
    state.settings.device = gamepadDeviceIds.disconnected;
    state.devices = [
      ...state.devices,
      {
        value: gamepadDeviceIds.disconnected,
        label: 'Selected controller (disconnected)',
        connected: false,
        native3D: false,
      },
    ];
  }
  if (fixture === 'session-only') state.sessionDevice = gamepadDeviceIds.session;
  if (fixture === 'preparing') state.input = 'preparing';
  if (fixture === 'input-unavailable') {
    state.input = 'unavailable';
    state.inputError = 'fixture input service is unavailable';
  }
  if (fixture === 'unsupported-3d') {
    state.settings.device = gamepadDeviceIds.generic;
    state.settings.view = '3d-normal';
  }
  if (['preparing-3d', 'unavailable-3d', 'waiting-output'].includes(fixture)) {
    state.settings.view = '3d-ghost';
    state.nativeView =
      fixture === 'preparing-3d'
        ? 'preparing'
        : fixture === 'unavailable-3d'
          ? 'unavailable'
          : 'waiting-output';
  }
  return state;
}

export function gamepadTarget(state: GamepadOverlayState): GamepadTarget {
  const { sourceId, itemId, runtime, editRevision, recordScope } = state;
  return { sourceId, itemId, runtime, editRevision, recordScope };
}
export function gamepadDeviceValue(state: GamepadOverlayState) {
  return state.sessionDevice ?? state.settings.device;
}
function selectedDevice(state: GamepadOverlayState) {
  const value = gamepadDeviceValue(state) || state.automaticDevice;
  return state.devices.find((device) => device.value === value);
}
export function gamepadViewChoices(state: GamepadOverlayState): GamepadChoice[] {
  const device = selectedDevice(state);
  const supported = device?.connected === true && device.native3D;
  const reason = supported ? '' : '3D view requires a connected controller with a 3D model';
  return [
    { value: '2d', label: '2D', selectable: true },
    { value: '3d-normal', label: '3D Normal', selectable: supported, reason },
    { value: '3d-ghost', label: '3D Ghost', selectable: supported, reason },
  ];
}
export function gamepadStatus(state: GamepadOverlayState): string {
  if (state.input === 'unavailable') return `Controller input unavailable: ${state.inputError}`;
  if (state.input === 'preparing') return 'Preparing controller input';
  const device = selectedDevice(state);
  if (state.settings.view !== '2d') {
    if (!device?.connected || !device.native3D)
      return '3D view requires a connected controller with a 3D model';
    if (state.nativeView === 'unavailable') return '3D view unavailable. Retry or select 2D.';
    if (state.nativeView === 'preparing') return 'Preparing 3D view';
    if (state.nativeView === 'waiting-output') return 'Waiting for a compatible 3D output.';
  }
  if (!device?.connected)
    return gamepadDeviceValue(state)
      ? 'Controller disconnected'
      : 'Waiting for controller (automatic)';
  return device.sessionOnly
    ? 'Controller connected (session-only identity)'
    : 'Controller connected';
}

function commitFixture(state: GamepadOverlayState, update: Partial<GamepadOverlayState>) {
  // Fixture revisions are opaque to UI callers. The simulation advances them on
  // saved edits, so a menu captured before an edit cannot address a newer scene.
  const token = /^(record:)?([0-9]+)$/.exec(state.editRevision);
  const editRevision = token
    ? `${token[1] ?? ''}${BigInt(token[2]) + 1n}`
    : `${state.editRevision}:next`;
  return { ...state, ...update, editRevision };
}

export function gamepadOverlayReducer(
  state: GamepadOverlayState,
  request: GamepadOverlayRequest,
): GamepadOverlayState {
  const target = request.target;
  if (
    !state.editable ||
    target.sourceId !== state.sourceId ||
    target.itemId !== state.itemId ||
    target.runtime !== state.runtime ||
    target.editRevision !== state.editRevision ||
    target.recordScope !== state.recordScope
  )
    return state;
  if (request.type === 'enabled') {
    if (request.value === state.enabled) return state;
    return commitFixture(state, { enabled: request.value });
  }
  if (request.type === 'opacity') {
    if (
      !Number.isFinite(request.value) ||
      request.value < 0 ||
      request.value > 1 ||
      request.value === state.opacity
    )
      return state;
    return commitFixture(state, { opacity: request.value });
  }
  if (request.type === 'retry') {
    if (!state.itemId || state.runtime === '0' || !/^[1-9][0-9]*$/.test(state.runtime))
      return state;
    return {
      ...state,
      retryCount: state.retryCount + 1,
      input: state.input === 'unavailable' ? 'preparing' : state.input,
      nativeView: state.settings.view === '2d' ? state.nativeView : 'preparing',
    };
  }
  if (!state.itemId) return state;
  if (request.action === 'select-device') {
    if (request.value !== '' && !/^[a-f0-9]{64}$/.test(request.value)) return state;
    if (new Set(state.devices.map((device) => device.value)).size !== state.devices.length)
      return state;
    const choice = state.devices.find((device) => device.value === request.value);
    if (!choice || choice.selectable === false) return state;
    if (choice.sessionOnly)
      return state.sessionDevice === choice.value
        ? state
        : { ...state, sessionDevice: choice.value };
    if (state.settings.device === choice.value)
      return state.sessionDevice === null ? state : { ...state, sessionDevice: null };
    return commitFixture(state, {
      sessionDevice: null,
      settings: { ...state.settings, device: choice.value },
    });
  }
  if (request.action === 'select-view') {
    const choice = gamepadViewChoices(state).find((view) => view.value === request.value);
    if (!choice || choice.selectable === false || state.settings.view === choice.value)
      return state;
    return commitFixture(state, {
      settings: { ...state.settings, view: choice.value as GamepadView },
    });
  }
  if (request.action === 'select-layout') {
    const choice = gamepadLayoutChoices.find((layout) => layout.value === request.value);
    if (!choice || state.settings.layout === choice.value) return state;
    return commitFixture(state, { settings: { ...state.settings, layout: choice.value } });
  }
  return state;
}
export function gamepadMenuTarget(state: GamepadOverlayState): SceneItemMenuTarget {
  return {
    ...gamepadTarget(state),
    editable: state.editable,
    canBringToFront: state.canBringToFront,
    canSendToBack: state.canSendToBack,
    outputVisible: state.outputVisible,
  };
}
export function gamepadDeviceMenuEntries(state: GamepadOverlayState): SceneItemMenuEntry[] {
  const value = gamepadDeviceValue(state);
  const selected = state.devices.find((choice) => choice.value === value);
  const choices = state.devices.slice(0, 16);
  if (selected && !choices.some((choice) => choice.value === value))
    choices[choices.length - 1] = selected;
  return [
    {
      sourceId: state.sourceId,
      itemId: state.itemId,
      runtime: state.runtime,
      action: 'select-device',
      label: 'Input device',
      value,
      valueLabel: selected?.label,
      enabled: state.editable && !!state.itemId,
      choices: choices.map(({ value: choiceValue, label, selectable }) => ({
        value: choiceValue,
        label,
        selectable,
      })),
    },
  ];
}
