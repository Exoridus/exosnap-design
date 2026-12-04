export const setupScenarios = [
  'checking',
  'install',
  'manage',
  'uninstall',
  'uninstall-data',
  'progress',
  'protected',
  'success',
  'reboot',
  'failure',
  'removed',
  'cancelled',
] as const;
export const updaterScenarios = [
  'idle',
  'checking',
  'available',
  'ready',
  'uptodate',
  'cancelled',
  'download',
  'progress',
  'verifying',
  'success',
  'reinstall',
  'long',
  'amber',
  'red',
  'reboot',
  'unknown',
  'repair',
  'repair-failed',
  'green',
] as const;
export type InstallerKind = 'setup' | 'updater';
export interface InstallerDevelopment {
  scope: 'user' | 'machine';
  runtimeRequired: boolean;
  canRemoveUserData: boolean;
  installedVersion: string;
  upgrading: boolean;
  declined: boolean;
  failure?: 'scope-conflict' | 'external-owner' | 'uac-declined';
}
export interface InstallerState {
  kind: InstallerKind;
  page: string;
  operation: 'install' | 'repair' | 'uninstall';
  progress: number;
  advance: boolean;
  desktopShortcut: boolean;
  removeUserData: boolean;
  popup: 'license' | 'details' | 'cancel' | null;
  cancelling: boolean;
  closed: boolean;
  minimized: boolean;
  effect: '' | 'launch' | 'restart' | 'log';
  development?: InstallerDevelopment;
}
export type InstallerAction =
  | {
      type:
        | 'primary'
        | 'secondary'
        | 'close'
        | 'minimize'
        | 'restore'
        | 'repair'
        | 'uninstall'
        | 'confirm-cancel'
        | 'dismiss-popup'
        | 'tick'
        | 'open-log';
    }
  | { type: 'popup'; popup: 'license' | 'details' }
  | { type: 'shortcut' | 'remove-data'; value: boolean };

export function createInstaller(
  kind: InstallerKind,
  scenario: string,
  development = false,
): InstallerState {
  const target = development && scenario.startsWith('v012-');
  const aliases: Record<string, string> =
    kind === 'setup'
      ? {
          '': 'install',
          ready: 'install',
          done: 'success',
          failed: 'failure',
          'failure-details': 'failure',
        }
      : {
          '': 'download',
          done: 'success',
          failed: 'amber',
          'amber-details': 'amber',
          'red-details': 'red',
          'unknown-details': 'unknown',
          'repair-failed-details': 'repair-failed',
        };
  const name = (target ? scenario.slice(5) : scenario).replace(new RegExp(`^${kind}-`), '');
  const developmentAliases: Record<string, string> =
    kind === 'setup'
      ? {
          'install-machine': 'install',
          'install-prerequisite': 'install',
          update: 'install',
          'uninstall-elevated': 'uninstall',
          denied: 'cancelled',
          'scope-conflict': 'failure',
          'external-owner': 'failure',
        }
      : { 'uac-declined': 'amber' };
  const page = (target ? developmentAliases[name] : undefined) ?? aliases[name] ?? name;
  const supported: readonly string[] = kind === 'setup' ? setupScenarios : updaterScenarios;
  return {
    kind,
    page:
      supported.includes(page) || (target && kind === 'updater' && page === 'package-manager')
        ? page
        : 'unsupported',
    operation:
      page === 'removed' || page.startsWith('uninstall')
        ? 'uninstall'
        : page.startsWith('repair')
          ? 'repair'
          : 'install',
    progress:
      page === 'protected'
        ? 96
        : page === 'verifying'
          ? 90
          : page === 'progress'
            ? kind === 'setup'
              ? 48
              : 72
            : page === 'reinstall'
              ? 35
              : page === 'download'
                ? 21
                : 0,
    advance: false,
    desktopShortcut: false,
    removeUserData: ['uninstall-data', 'removed'].includes(page),
    popup: name.endsWith('-details') ? 'details' : null,
    cancelling: false,
    closed: false,
    minimized: false,
    effect: '',
    ...(target
      ? {
          development: {
            scope: name === 'install-machine' ? ('machine' as const) : ('user' as const),
            runtimeRequired: name === 'install-prerequisite',
            canRemoveUserData: name !== 'uninstall-elevated',
            installedVersion:
              name === 'update'
                ? '0.11.0'
                : ['manage', 'uninstall', 'uninstall-data'].includes(page)
                  ? '0.12.0'
                  : '',
            upgrading: name === 'update',
            declined: name === 'denied',
            ...(['scope-conflict', 'external-owner', 'uac-declined'].includes(name)
              ? { failure: name as InstallerDevelopment['failure'] }
              : {}),
          },
        }
      : {}),
  };
}
export function installerDecision(state: InstallerState) {
  return (
    state.kind === 'setup' &&
    ['install', 'manage', 'uninstall', 'uninstall-data'].includes(state.page)
  );
}
export function installerWorking(state: InstallerState) {
  return state.kind === 'setup'
    ? ['checking', 'progress', 'protected'].includes(state.page)
    : ['checking', 'download', 'reinstall', 'progress', 'verifying', 'repair'].includes(state.page);
}
export function installerCloseEnabled(state: InstallerState) {
  if (state.kind === 'setup')
    return (
      !['checking', 'protected'].includes(state.page) &&
      !state.cancelling &&
      !(state.page === 'progress' && state.progress === 0)
    );
  return !['progress', 'verifying', 'repair'].includes(state.page);
}
export function installerElevationRequired(state: InstallerState) {
  return (
    installerDecision(state) &&
    (!state.development ||
      state.development.scope === 'machine' ||
      (state.development.runtimeRequired && state.operation !== 'uninstall'))
  );
}
function begin(state: InstallerState, operation: InstallerState['operation']): InstallerState {
  return {
    ...state,
    operation,
    page: state.kind === 'setup' ? 'progress' : operation === 'repair' ? 'repair' : 'download',
    progress: 0,
    advance: true,
    cancelling: false,
    popup: null,
    effect: '',
  };
}
function requestClose(state: InstallerState): InstallerState {
  if (!installerCloseEnabled(state)) return state;
  return installerWorking(state)
    ? { ...state, popup: 'cancel' }
    : { ...state, closed: true, popup: null };
}
export function installerReducer(state: InstallerState, action: InstallerAction): InstallerState {
  if (state.closed && action.type !== 'restore') return state;
  switch (action.type) {
    case 'restore':
      return { ...state, closed: false, minimized: false, effect: '' };
    case 'minimize':
      return { ...state, minimized: true };
    case 'close':
      return requestClose(state);
    case 'dismiss-popup':
      return { ...state, popup: null };
    case 'popup':
      return { ...state, popup: action.popup };
    case 'open-log':
      return { ...state, effect: 'log' };
    case 'shortcut':
      return state.kind === 'setup' && state.page === 'install'
        ? { ...state, desktopShortcut: action.value }
        : state;
    case 'remove-data':
      return state.kind === 'setup' &&
        state.operation === 'uninstall' &&
        installerDecision(state) &&
        state.development?.canRemoveUserData !== false
        ? {
            ...state,
            removeUserData: action.value,
            page: action.value ? 'uninstall-data' : 'uninstall',
          }
        : state;
    case 'repair':
      return state.page === 'manage' || ['unknown', 'repair-failed'].includes(state.page)
        ? begin(state, 'repair')
        : state;
    case 'uninstall':
      return state.kind === 'setup' && state.page === 'manage'
        ? { ...state, page: 'uninstall', operation: 'uninstall', removeUserData: false }
        : state;
    case 'secondary':
      return state.kind === 'setup' && ['uninstall', 'uninstall-data'].includes(state.page)
        ? { ...state, page: 'manage', operation: 'install', removeUserData: false }
        : requestClose(state);
    case 'confirm-cancel':
      if (state.popup !== 'cancel' || !installerCloseEnabled(state)) return state;
      return state.kind === 'setup'
        ? { ...state, popup: null, cancelling: true, advance: true }
        : { ...state, popup: null, closed: true, advance: false };
    case 'primary': {
      if (state.popup) return state;
      if (state.kind === 'setup') {
        if (state.page === 'install' || ['uninstall', 'uninstall-data'].includes(state.page))
          return begin(state, state.operation);
        if (state.page === 'success') return { ...state, effect: 'launch' };
        if (state.page === 'reboot') return { ...state, effect: 'restart' };
        return state;
      }
      if (state.page === 'package-manager') return requestClose(state);
      if (state.page === 'amber' && state.development?.failure === 'uac-declined')
        return { ...state, page: 'progress', progress: 60, advance: true, popup: null, effect: '' };
      if (['idle', 'uptodate'].includes(state.page))
        return { ...state, page: 'checking', progress: 0, advance: true };
      if (['available', 'amber', 'red', 'long'].includes(state.page))
        return begin(state, 'install');
      if (state.page === 'ready')
        return { ...state, page: 'progress', progress: 60, advance: true };
      if (['unknown', 'repair-failed'].includes(state.page)) return begin(state, 'repair');
      if (state.page === 'green') return { ...state, effect: 'launch' };
      if (['reboot', 'cancelled', 'success'].includes(state.page)) return requestClose(state);
      return state;
    }
    case 'tick': {
      if (!state.advance || state.popup) return state;
      if (state.cancelling)
        return { ...state, page: 'cancelled', cancelling: false, advance: false };
      if (state.page === 'checking')
        return { ...state, page: state.kind === 'setup' ? 'install' : 'available', advance: false };
      const progress = Math.min(100, state.progress + 8);
      if (state.kind === 'setup')
        return progress >= 100
          ? {
              ...state,
              page: state.operation === 'uninstall' ? 'removed' : 'success',
              progress: 100,
              advance: false,
            }
          : { ...state, page: progress >= 90 ? 'protected' : 'progress', progress };
      if (['download', 'reinstall'].includes(state.page))
        return progress >= 60
          ? { ...state, page: 'ready', progress: 60, advance: false }
          : { ...state, progress };
      return progress >= 100
        ? { ...state, page: 'success', progress: 100, advance: false }
        : { ...state, page: progress >= 90 ? 'verifying' : state.page, progress };
    }
  }
}
