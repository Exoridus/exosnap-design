/** Native policy: NotificationEvent.h, NotificationHubPolicy.h and NotificationEntryModel.cpp. */
export type NotificationTone = 'success' | 'info' | 'caution' | 'error';
export type NotificationType =
  | 'LowStorage'
  | 'Saved'
  | 'UnexpectedStop'
  | 'RecoveryAvailable'
  | 'UpdateAvailable'
  | 'FramesDropped'
  | 'SettingsRepaired'
  | 'PresetSwitched'
  | 'HotkeyConflict'
  | 'SettingsSaveFailed'
  | 'AudioDefaultDeviceChanged'
  | 'AudioSourceDegraded'
  | 'CaptureActionFailed'
  | 'FrameCaptured'
  | 'RecoveryProtectionUnavailable'
  | 'SettingsLoadFailed'
  | 'PresetTransferFailed'
  | 'WindowCaptureStalled'
  | 'ElevationRequired';
export type NotificationActionId =
  | 'OpenFolder'
  | 'OpenRecovery'
  | 'ChangeFolder'
  | 'ShowFile'
  | 'Discard'
  | 'OpenUpdate'
  | 'Edit'
  | 'OpenDiagnostics'
  | 'UndoPresetSwitch'
  | 'OpenHotkeys'
  | 'SendReport';
export type NotificationText = string | { de: string; en: string };
export interface NotificationEvent {
  type: NotificationType;
  title: NotificationText;
  body?: NotificationText;
  action?: NotificationActionId;
  secondaryAction?: NotificationActionId;
  payload?: string;
  origin: 'fixture' | 'simulation';
}
export interface NotificationEntry {
  key: string;
  sequence: number;
  event: NotificationEvent;
  receivedAt: number;
  unread: boolean;
}
export interface NotificationsState {
  entries: NotificationEntry[];
  hubOpen: boolean;
  nextSequence: number;
}
export type NotificationScenario = 'empty' | 'many' | 'information' | 'history';
export interface NotificationActionTarget {
  key: string;
  sequence: number;
  action: NotificationActionId;
}
export interface NotificationActionRequest extends NotificationActionTarget {
  payload: string;
}
export type NotificationsAction =
  | { type: 'record'; event: NotificationEvent; at?: number }
  | { type: 'open' | 'close' | 'toggle' | 'mark-all-read' | 'dismiss-all' }
  | { type: 'dismiss' | 'mark-read'; key: string; sequence: number }
  | { type: 'remove-key'; key: string }
  | ({ type: 'trigger' } & NotificationActionTarget)
  | { type: 'reset'; scenario?: NotificationScenario; open?: boolean };

export const NOTIFICATION_FIXTURE_TIME = Date.UTC(2026, 7, 10, 17, 12);
const tones: Record<NotificationType, NotificationTone> = {
  Saved: 'success',
  FrameCaptured: 'success',
  LowStorage: 'error',
  UnexpectedStop: 'error',
  SettingsSaveFailed: 'error',
  CaptureActionFailed: 'error',
  PresetTransferFailed: 'error',
  FramesDropped: 'caution',
  AudioSourceDegraded: 'caution',
  AudioDefaultDeviceChanged: 'caution',
  RecoveryAvailable: 'caution',
  HotkeyConflict: 'caution',
  SettingsRepaired: 'caution',
  RecoveryProtectionUnavailable: 'caution',
  SettingsLoadFailed: 'caution',
  WindowCaptureStalled: 'caution',
  ElevationRequired: 'caution',
  UpdateAvailable: 'info',
  PresetSwitched: 'info',
};
const stableKeys: Partial<Record<NotificationType, string>> = {
  LowStorage: 'low-disk',
  RecoveryAvailable: 'recovery-available',
  PresetSwitched: 'preset-switched',
  AudioSourceDegraded: 'audio-source-degraded',
  AudioDefaultDeviceChanged: 'audio-default-device-changed',
  UpdateAvailable: 'update-available',
  WindowCaptureStalled: 'window-capture-stalled',
};
export const notificationTone = (type: NotificationType): NotificationTone => tones[type];
export const notificationText = (value: NotificationText | undefined, locale: 'de' | 'en') =>
  typeof value === 'string' ? value : (value?.[locale] ?? '');
export const notificationTimestamp = (timestamp: number) => {
  const date = new Date(timestamp);
  return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
};
export function notificationSummary(state: Pick<NotificationsState, 'entries'>) {
  let unreadCount = 0,
    worstUnreadTone: NotificationTone | '' = '',
    worstRank = 0;
  for (const entry of state.entries) {
    if (!entry.unread) continue;
    unreadCount++;
    const tone = notificationTone(entry.event.type);
    const rank = tone === 'error' ? 3 : tone === 'caution' ? 2 : 1;
    if (rank > worstRank) {
      worstRank = rank;
      worstUnreadTone = tone;
    }
  }
  return { unreadCount, worstUnreadTone };
}
export function resolveNotificationAction(
  state: NotificationsState,
  target: NotificationActionTarget,
): NotificationActionRequest | null {
  const entry = state.entries.find(
    (item) => item.key === target.key && item.sequence === target.sequence,
  );
  return entry &&
    (entry.event.action === target.action || entry.event.secondaryAction === target.action)
    ? { ...target, payload: entry.event.payload ?? '' }
    : null;
}
export function notificationsReducer(
  state: NotificationsState,
  action: NotificationsAction,
): NotificationsState {
  switch (action.type) {
    case 'record': {
      const sequence = state.nextSequence;
      const key = stableKeys[action.event.type] ?? `evt-${sequence}`;
      const entry: NotificationEntry = {
        key,
        sequence,
        event: action.event,
        receivedAt:
          action.at !== undefined && Number.isFinite(action.at)
            ? action.at
            : NOTIFICATION_FIXTURE_TIME + (sequence - 1) * 1000,
        unread: notificationTone(action.event.type) !== 'success',
      };
      return {
        ...state,
        nextSequence: sequence + 1,
        entries: [entry, ...state.entries.filter((item) => item.key !== key)],
      };
    }
    case 'open':
    case 'close': {
      const hubOpen = action.type === 'open';
      return state.hubOpen === hubOpen ? state : { ...state, hubOpen };
    }
    case 'toggle':
      return { ...state, hubOpen: !state.hubOpen };
    case 'mark-all-read':
      return state.entries.some((entry) => entry.unread)
        ? {
            ...state,
            entries: state.entries.map((entry) =>
              entry.unread ? { ...entry, unread: false } : entry,
            ),
          }
        : state;
    case 'trigger':
      return resolveNotificationAction(state, action)
        ? notificationsReducer(state, {
            type: 'mark-read',
            key: action.key,
            sequence: action.sequence,
          })
        : state;
    case 'mark-read': {
      const index = state.entries.findIndex(
        (entry) => entry.key === action.key && entry.sequence === action.sequence && entry.unread,
      );
      return index < 0
        ? state
        : {
            ...state,
            entries: state.entries.map((entry, at) =>
              at === index ? { ...entry, unread: false } : entry,
            ),
          };
    }
    case 'dismiss': {
      const entries = state.entries.filter(
        (entry) => entry.key !== action.key || entry.sequence !== action.sequence,
      );
      return entries.length === state.entries.length ? state : { ...state, entries };
    }
    case 'remove-key': {
      const entries = state.entries.filter((entry) => entry.key !== action.key);
      return entries.length === state.entries.length ? state : { ...state, entries };
    }
    case 'dismiss-all':
      return state.entries.length ? { ...state, entries: [] } : state;
    case 'reset':
      return { ...createNotifications(action.scenario), hubOpen: action.open ?? false };
  }
}

const localized = (de: string, en: string) => ({ de, en });
/** Exact event order from QuickApplication::applyShellVisualScenarios(), with a fixed fixture clock. */
const manyFixture: NotificationEvent[] = [
  {
    type: 'FramesDropped',
    origin: 'fixture',
    title: localized('Frames wurden verworfen', 'Frames were dropped'),
    body: localized(
      '122 Frames haben den Encoder während der letzten Aufnahme nicht erreicht.',
      '122 frames did not reach the encoder during the last recording.',
    ),
    action: 'OpenDiagnostics',
  },
  {
    type: 'HotkeyConflict',
    origin: 'fixture',
    title: localized(
      'Ein Hotkey konnte nicht registriert werden',
      'A hotkey could not be registered',
    ),
    body: localized(
      'Ctrl+Shift+R wird von einer anderen Anwendung verwendet. Der Hotkey ist deshalb in dieser Sitzung inaktiv. Ändern Sie ihn in den Einstellungen oder schließen Sie die andere Anwendung und starten Sie ExoSnap neu.',
      'Ctrl+Shift+R is held by another application, so the shortcut is inactive this session. Rebind it in Settings, or close whatever holds it and restart ExoSnap.',
    ),
    action: 'OpenHotkeys',
  },
  {
    type: 'SettingsSaveFailed',
    origin: 'fixture',
    title: localized(
      'Einstellungen konnten nicht gespeichert werden',
      'Settings could not be saved',
    ),
    body: localized(
      'Die Einstellungsdatei ist in einem anderen Programm geöffnet und konnte nicht gespeichert werden. Die letzte Änderung geht beim Neustart von ExoSnap verloren. Weitere Änderungen können erst gespeichert werden, wenn das andere Programm die Datei freigibt.',
      'The settings file is open in another program and could not be written. The change you just made will be lost when ExoSnap restarts, and every further change will fail the same way until the file is released.',
    ),
  },
  {
    type: 'RecoveryAvailable',
    origin: 'fixture',
    title: localized('Eine Aufnahme kann wiederhergestellt werden', 'A recording can be recovered'),
    body: localized(
      'Eine nicht abgeschlossene Aufnahme vom 9. August 2026 wurde gefunden.',
      'An unfinished recording from 09 Aug 2026 was found.',
    ),
    action: 'OpenRecovery',
    secondaryAction: 'Discard',
  },
  {
    type: 'LowStorage',
    origin: 'fixture',
    title: localized('Speicherplatz wird knapp', 'Storage running low'),
    body: localized(
      'Die Aufnahme wurde gestoppt. Auf dem Ausgabelaufwerk ist kaum noch Speicherplatz frei.',
      'Recording stopped - output drive is critically low on disk space.',
    ),
    action: 'ChangeFolder',
  },
  {
    type: 'WindowCaptureStalled',
    origin: 'fixture',
    title: localized(
      'Die Fensteraufnahme scheint stillzustehen',
      'Window capture appears to have stalled',
    ),
    body: localized(
      'Seit 12 Sekunden ist kein neuer Frame vom aufgenommenen Fenster angekommen. Die Aufnahme läuft weiter, das Fenster könnte jedoch eingefroren sein.',
      'No new frame has arrived from the captured window for 12 seconds. The recording is still running, but the captured window may be frozen.',
    ),
    action: 'OpenDiagnostics',
  },
  {
    type: 'Saved',
    origin: 'fixture',
    title: localized('Aufnahme gespeichert', 'Recording saved'),
    body: '2026-08-10 21-14-08.mkv - 2:34, 412 MB',
    action: 'Edit',
    secondaryAction: 'OpenFolder',
    payload: 'fixture-recording',
  },
];
export function createNotifications(scenario: NotificationScenario = 'empty'): NotificationsState {
  let state: NotificationsState = { entries: [], hubOpen: false, nextSequence: 1 };
  const events: NotificationEvent[] =
    scenario === 'many'
      ? manyFixture
      : scenario === 'information'
        ? [
            {
              type: 'UpdateAvailable',
              origin: 'fixture',
              title: localized('Update verfügbar', 'Update available'),
              body: localized(
                'Eine neue Version ist bereit zur Installation.',
                'A new version is ready to install.',
              ),
              action: 'OpenUpdate',
            },
          ]
        : scenario === 'history'
          ? Array.from({ length: 120 }, (_, index) => ({
              type: 'CaptureActionFailed' as const,
              origin: 'fixture' as const,
              title: localized(`Verlaufseintrag ${index + 1}`, `History event ${index + 1}`),
              body: localized(
                'Synthetischer Eintrag zum Prüfen von Verlauf und Bildlauf.',
                'Synthetic entry for testing retained history and scrolling.',
              ),
              action: 'OpenDiagnostics' as const,
            }))
          : [];
  for (const event of events)
    state = notificationsReducer(state, { type: 'record', event, at: NOTIFICATION_FIXTURE_TIME });
  return state;
}

export const notificationActionLabels: Record<NotificationActionId, { de: string; en: string }> = {
  OpenFolder: localized('Im Ordner anzeigen', 'Show in folder'),
  OpenRecovery: localized('Wiederherstellen', 'Recover'),
  ChangeFolder: localized('Ordner ändern', 'Change folder'),
  ShowFile: localized('Datei anzeigen', 'Show file'),
  Discard: localized('Verwerfen', 'Discard'),
  OpenUpdate: localized('Update anzeigen', 'View update'),
  Edit: localized('Bearbeiten', 'Edit'),
  OpenDiagnostics: localized('Diagnose öffnen', 'View diagnostics'),
  UndoPresetSwitch: localized('Rückgängig', 'Undo'),
  OpenHotkeys: localized('Neu belegen', 'Rebind'),
  SendReport: localized('Bericht senden', 'Send report'),
};
