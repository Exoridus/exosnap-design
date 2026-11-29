# Notification bell and retained history

The shell now uses a reusable `NotificationBell` and `NotificationHub`, backed by a deterministic local reducer. The bell, list, explicit read and dismissal actions, and completed-recording handoff work in the browser. The session does not connect to the operating system's notification service, capture engine, filesystem or recovery manager.

The native authority is released ExoSnap 0.11.0 at **`cee33654a26bb10e3ad020e62f75e2c4756d337b`**. The implementation is a source-backed partial port, not a native pixel-equivalence result.

The [released-baseline reconciliation](../references/product-baseline.json) checked the component sources; NotificationBell.qml and NotificationHub.qml are unchanged from the imported QML. Historical captures and dated verification evidence retain their original provenance.

## Native authorities

| Source                                                                                                                                                                                                                                                                                            | Contract used                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [NotificationBell.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/NotificationBell.qml)                                                                                                                                            | Four original SVG paths, 40 × 40 title-band cell, urgency dot, accessible count and Space activation |
| [NotificationHub.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/NotificationHub.qml)                                                                                                                                              | 380 px panel, empty/list geometry, entry layout, read/dismiss/actions and outside/Escape dismissal   |
| [NotificationHubPolicy.h](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/NotificationHubPolicy.h)                                                                                                                                      | Event tones and stable replacement keys                                                              |
| [NotificationEntryModel.cpp](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/NotificationEntryModel.cpp)                                                                                                                                | Newest-first retained history, replacement, success-as-read, explicit reading and dismissal          |
| [NotificationsAdapter.cpp](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/NotificationsAdapter.cpp)                                                                                                                                    | Unread summary, offered-action validation and action-trigger read transition                         |
| [NotificationEvent.h](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/notifications/NotificationEvent.h)                                                                                                                                                    | Typed event and action vocabulary                                                                    |
| [AppShell.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/AppShell.qml) and [QuickApplication.cpp](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/QuickApplication.cpp) | Bell anchoring, seven-event visual recipe, saved recording event and action routing                  |
| [ExoChevron.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/ExoChevron.qml)                                                                                                                                                        | Action chevron geometry                                                                              |

The supplied source snapshot contains the QML and application recipes. The model, policy and adapter files were additionally read from that exact upstream commit. Their contents are not bundled as runtime code.

## Ownership and data format

[`src/mocks/notifications.ts`](../src/mocks/notifications.ts) owns the pure reducer, native type/action vocabulary, localized fixture text and summary calculation. [`src/components/Notifications.tsx`](../src/components/Notifications.tsx) renders the bell and hub and manages browser focus and list windowing. [`src/windows/AppShell.tsx`](../src/windows/AppShell.tsx) owns the session state and translates a permitted action into an application route or an explicit local simulation dialog.

`NotificationEvent` carries a typed `type`, a `title`, optional `body`, optional primary and secondary action identifiers, an optional inert string payload, and `origin: 'fixture' | 'simulation'`. Title and body are either a string or `{ de, en }`, so switching locale does not recreate or clear the history. The reducer adds `key`, monotonically increasing `sequence`, numeric `receivedAt` and `unread` to form a `NotificationEntry`.

```ts
dispatch({
  type: 'record',
  event: {
    type: 'Saved',
    title: { de: 'Aufnahme gespeichert', en: 'Recording saved' },
    body: 'Recording 1.mkv',
    action: 'Edit',
    secondaryAction: 'OpenFolder',
    payload: 'simulated-recording-1',
    origin: 'simulation',
  },
});
```

The model is internal, typed application state. It is not an additional import/export format and is not included in an Inspector design document. Payloads are passed as strings to the local action adapter; they are not evaluated as code, URLs or filesystem paths. A callback is accepted only when its key and sequence identify the current entry and that entry actually offers the requested action. Replaced or dismissed rows therefore cannot invoke a stale action.

The session starts fresh on mount or an explicit external scenario change. Ordinary application navigation, opening/closing the hub and changing theme or locale preserve its records. No IndexedDB or browser-storage persistence is claimed for notification history. Inspector experiments retain the existing design-document contract independently of application session state.

## Retention and unread policy

Every event remains until explicitly dismissed, cleared or removed through the keyed model operation. There is no age limit, automatic eviction or arbitrary maximum history length. New events appear first. The following seven event types replace their current keyed record and move the replacement to the front; all other event types receive unique sequence keys.

| Native event                | Stable key                     |
| --------------------------- | ------------------------------ |
| `LowStorage`                | `low-disk`                     |
| `RecoveryAvailable`         | `recovery-available`           |
| `PresetSwitched`            | `preset-switched`              |
| `AudioSourceDegraded`       | `audio-source-degraded`        |
| `AudioDefaultDeviceChanged` | `audio-default-device-changed` |
| `UpdateAvailable`           | `update-available`             |
| `WindowCaptureStalled`      | `window-capture-stalled`       |

Success events (`Saved` and `FrameCaptured`) arrive read. Other event tones arrive unread. Opening or closing the hub never marks entries read. **Mark all read** changes only unread state; **Clear all** removes the entries while leaving the hub open. Invoking an offered action marks that entry read and retains both the record and its actions.

The bell summarizes only unread entries. Error outranks caution, which outranks information. The standalone bell maps a supplied success tone to the information dot; normal successful model events are already read and produce no dot. The unread number appears in the accessible name, never as a visible badge.

Fixture timestamps use a fixed UTC clock beginning at `2026-08-10T17:12:00Z`; local events advance that clock by sequence. This makes screenshots and tests reproducible. They are not timestamps of a real recording or a reproduction of native local-time formatting.

## Geometry, focus and interaction

The bell uses the original 16 × 16 paths with a 1.4 px stroke inside a 40 × 40 band cell. Its unread dot is 7 px with the source 9 px top/right offset and 1.5 px surface border. The hub is right-aligned with the bell, 4 px below the title band. Its logical width is 380 px; height is 190 px when empty and 460 px when populated. Both follow the preview's existing scale transform.

The browser hub is a nonmodal labelled dialog. Opening it focuses **Mark all read** when populated or the panel when empty. Escape closes it and returns focus to the bell. A pointer press outside the panel and its bell anchor closes it without stealing focus from the clicked destination. The bell itself is excluded from outside dismissal so a single click closes an open hub without immediately reopening it. Space toggles once per press; Enter is deliberately suppressed to match the native title-band item.

Dismissal moves focus to the next surviving row's dismiss button, the previous row when at the end, or the panel/header fallback. Clearing all focuses the empty panel. Actions keep the history open unless the shell must show a separate local simulation dialog; closing that dialog reopens the hub and restores its primary focus target. Native browser buttons supply standard keyboard activation for row and header actions. Edit mode preserves the authoring surface by suppressing ordinary outside dismissal and intercepting the native selection interactions through the existing Inspector layer.

Up to 30 entries remain fully mounted. Larger histories retain the entire model while rendering a measured window of rows with overscan and spacer heights. The list reports its full count through `aria-setsize`/`aria-posinset`, preserves scroll position across closure, and advances to an adjacent mounted range when Tab reaches the rendered boundary. The 120-entry story exercises this rendering boundary; it is a synthetic stress fixture, not a native capture family.

## Application actions

Stopping an active simulated recording creates one read `Saved` entry with **Edit** and **Show in folder** actions. Loading a completed preset or revisiting a surface does not manufacture another saved result. A later recording creates a second retained entry.

| Action                                                                                | Current local outcome                                                                                                      |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `Edit`                                                                                | Navigates to the existing Editor session and preserves its document state; it does not decode or import new recorded media |
| `OpenDiagnostics`                                                                     | Navigates to Diagnostics                                                                                                   |
| `ChangeFolder`, `OpenUpdate`, `OpenHotkeys`                                           | Navigate to Settings; no native file picker or specific settings-card focus is claimed                                     |
| `OpenFolder`, `ShowFile`, `OpenRecovery`, `Discard`, `UndoPresetSwitch`, `SendReport` | Show an explicit local simulation explanation; no operating-system, recovery or report action runs                         |

The adapter does not synthesize a toast or an OS notification. Engine events, notification preferences, quiet-mode policy, filesystem work, recovery transactions and report sending remain outside this implementation.

## Stories and native scenario mapping

| Story ID                                 | Scenario and purpose                                                                                                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `components-notifications--bell`         | Individual count/tone/open Controls and a severity matrix; activation updates the open Control and Actions callback  |
| `components-notifications--hub`          | Native seven-event fixture with synchronized open Control, read/dismiss/clear operations and visible action outcomes |
| `components-notifications--empty`        | Shared hub's empty state                                                                                             |
| `components-notifications--long-history` | Synthetic 120-entry history for retention, scrolling and keyboard behavior                                           |
| `windows-notifications--empty`           | Actual shell with native `notification-hub` scenario, initially empty and open                                       |
| `windows-notifications--many`            | Actual shell with native `notification-hub-many` scenario, initially seven entries and open                          |

The seven-entry order is Saved, WindowCaptureStalled, LowStorage, RecoveryAvailable, SettingsSaveFailed, HotkeyConflict and FramesDropped, matching the source recipe's newest-first presentation. Its source German text is preserved. The supplied native hub screenshots are the primary `notification-hub*.png` files; `.quickOverlayNotificationToast.png` is a different toast layer and is not evidence of hub rendering.

The older `Windows/Auxiliary` notification example remains a generic Notice gallery. It is not the native hub and is not used for native hub coverage or evidence. Native scenario mapping points to the two dedicated window stories above.

## Verification boundary

Twenty focused reducer, component and shell tests cover replacement/retention, stale-action rejection, unread summary, localized text, keyboard/outside dismissal, focus recovery, list mounting and the recording-to-Editor action. The real-browser specification is [`tests/notifications.spec.ts`](../tests/notifications.spec.ts): it exercises empty and populated geometry, both appearances, 50% scaling at 860 × 700, explicit read/dismiss/clear, two completed recordings, the retained Editor action, local folder-action explanation and long-history scroll restoration.

All three browser workflows passed across the initial run and one focused retry. The retry corrected a single-wheel test assumption after measuring Firefox's viewport-sized wheel normalization; runtime and timeouts were unchanged. Observed results, the preserved initial failure and inspected candidate captures are recorded in the [dated evidence report](evidence/notification-hub-2026-11-29.md). Source correspondence and passing interactions do not establish native pixel equality, Qt focus/tooltip equivalence, cross-monitor density behavior or service integration. Browser font metrics, SVG rasterization, measured DOM list windowing and deterministic UTC timestamps remain explicit differences.
