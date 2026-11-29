# Released recorder controls

These shared React controls implement the released native contracts at `cee33654a26bb10e3ad020e62f75e2c4756d337b`. Product components and Storybook use the same implementations. Their state and effects belong to the surrounding simulation; none starts native capture, accesses a device, manipulates an operating-system tray, or measures live recording performance.

## Source authority

| React implementation                       | Native authority                                                                         | Contract represented                                                                              |
| ------------------------------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/components/RecordSplitButton.tsx`     | `app/quick/ExoSnap/Quick/RecordSplitButton.qml`, `RecordViewModelAdapter.cpp`            | Immediate main action, 3/5/10-second choices, cancellation and busy presentation                  |
| `src/components/SceneItemContextMenu.tsx`  | `app/quick/ExoSnap/Quick/SceneItemContextMenu.qml`, `SettingsAdapter.cpp`                | Source-owned choices, captured item identity and revision, host stacking/visibility/removal       |
| `src/components/PreviewMetricsOverlay.tsx` | `app/quick/ExoSnap/Quick/PreviewMetricsOverlay.qml`, `RecordPage.qml`                    | Controlled metrics disclosure, separate rates and fixed precision, fixed-dark preview colors      |
| `src/windows/ShellTray.tsx`                | `app/quick/ExoSnap/Quick/ShellTray.qml`, `TrayAdapter.cpp`, `app/models/ShellPresence.h` | Caller-owned transport capabilities, menu order, blocked caption and window/notification requests |
| `src/components/NativePopup.tsx`           | `app/quick/ExoSnap/Quick/ExoMenu.qml`, `ExoMenuItem.qml`                                 | Bounded in-window menu, border without shadow, label/value/submenu rows                           |

The tray notification glyph follows `app/ui/brand/ShellIconRenderer.cpp` and the constants in `BrandMark.h`. Other glyphs reuse the existing source-backed library.

## Record split button

`canStart` is required. Countdown, preparing, finalizing and compact flags default to false. Unknown finalizing progress is `-1`; the percentage appears only after a nonnegative measurement exists. Normal height is 44 px with a 40 px chevron; compact height is 36 px with a 34 px chevron.

The main action invokes `onCountdownChange(0)` and then `onStart(0)`. Choosing 3, 5 or 10 seconds invokes the same pair in that order with the chosen value. The optional countdown callback is synchronous, matching native configuration-before-start semantics. An owner that dispatches a single reducer action can use only the supplied `onStart(seconds)` value. During countdown, the main action calls `onCancelCountdown()` and does not reset the stored delay. The chevron is disabled during countdown and busy states. Hover opens it after 250 ms and leaving does not close an open menu.

`renderMain(button)` lets Recorder preserve its existing `Editable` wrapper and semantic ID around the real shared Button. `accessibleLabel` can preserve an existing application entry label; otherwise the exact native action names are used. Product state and event handlers remain owned by Recorder.

## Source toggles and action buttons

`src/components/RecordSourceToggle.tsx` and `src/components/RecordActionButton.tsx` implement their namesake QML files and the shared `ExoTheme.dockFill`, `dockBorder` and `dockInk` rules. `RecordTransportDock.qml` supplies availability and reasons. Both controls use 44 px circles, or 36 px when `compact` is true; the dock chooses compact below its source `widthRegular` threshold of 1000 logical pixels. Recommended rectangular actions reserve 132 px, or 112 px compact. Their text remains the native 16 px section-title size.

`RecordSourceToggle` requires `shortLabel`, `accessibleLabel` and `onClick`. Its `glyph` uses an existing source-backed library icon; without one, the 10 px monospace short label is shown. `available`, `checkedState`, `errorState`, `meterLevel`, `compact` and `unavailableReason` remain controlled inputs. The accessible control is a checkbox. Its callback requests a change; it never silently changes the caller's state. The optional typed `onContextMenu` handler preserves source configuration on available controls.

Source state remains visible while interaction is locked. A checked unavailable source keeps the full accent on its glyph and ring and uses the native 12% accent-tinted dock fill. A checked available source uses 22% accent tint. Meter levels are clamped to 0–1 and are not gated on availability. Three SVG bands are clipped inside the control's circle: normal from 0 to .72, caution from .72 to .9, and alarm above .9. Each band's color stays at the same meter-scale position as the level changes. The story identifies its supplied levels as fixtures outside the product control.

`RecordActionButton` requires `accessibleLabel` and `onClick`. It accepts `text`, `glyph`, `round`, `emphasised`, `emphasisColor`, `emphasisTextColor` and `emphasisOutlined`, in addition to the shared availability/compact/reason inputs. The default emphasis uses the accent. Native Stop passes error/error-ink colors; while paused it stays the same width and uses an outlined treatment beside Resume. A glyph replaces the visible text, while the accessible name remains complete.

The internal `RecordControlFrame` keeps the hover scope active around an actually disabled button. After 400 ms it displays the name and any supplied reason on separate lines, clamped inside the application viewport. It also supplies the native unavailable accessibility description. A reason can appear while a control is available, such as a camera failure that the user can still configure. State changes never move keyboard focus. The six focused tests in `tests/record-dock-controls.test.tsx` cover controlled input, keyboard/context actions, disabled activation, tooltip timing/reasons, fixed meter zones under a lock and focus preservation.

## Scene item context menu

At opening, the caller captures a `SceneItemMenuTarget` containing `sourceId`, `itemId`, `runtime`, `editRevision`, and the four capability fields: `editable`, `canBringToFront`, `canSendToBack`, `outputVisible`. Pass the current identity separately as `currentTarget`; use null after removal. Do not mutate the captured target to follow the current selection.

Registered source entries appear before host commands. An entry carries its source/item/runtime, action name, current choice, display value, enabled state and allowed choices. The submenu marks the current choice and disables choices whose `selectable` value is false. Selection sends `onChoice(entry, value)`, retaining the captured source action payload. Host rows send `onCommand(capturedIdentity, command)` where command is `front`, `back`, `hide`, `show` or `remove`.

The control disables stale menus and checks identity again at dispatch. A mismatched source entry is rejected. Both callbacks may return false when their owner rejects a request; `onRejected` provides an optional visible explanation. The owner still rechecks its reducer state/capabilities before mutating a real scene, just as the native adapter does. Native item movement and device configuration remain in their own state owners.

Provide an anchor inside the logical application viewport and optionally the browser client-coordinate opening point. Main menus and submenus clamp within that viewport, including at Fit scale; right-edge submenus flip left. Escape restores the triggering focus; arrow keys navigate enabled choices. In-window portals remain descendants of the application canvas, so whole-application PNG capture includes an open menu. Menus rendered outside a Workbench fall back to a body portal bounded by the browser viewport.

## Preview metrics

The overlay is controlled by `expanded` and `onToggle`. The caller supplies frame readiness, scene presentation rate, source delivery rate and p95/p99 frame times. Rates use one decimal; frame times use two. The source and scene rates are intentionally distinct.

`RecordPage.qml` loads this overlay only for `benchmarkInteractionActive`. It should therefore be exposed through the metrics story or an explicitly identified harness scenario, not added to ordinary Recorder use. The story labels its values as a deterministic fixture outside the native control. Those values are not recording or browser telemetry. The overlay keeps the native near-black translucent surface and dark overlay colors in both application appearances.

## Shell tray presentation

The caller supplies `recordItem`, `pauseResumeItem` and `stopItem`. Each contains localized text, a library glyph, an enabled flag and the action to request. `ShellTray` does not derive transport legality from recording state. All three rows remain present when disabled. Triggering a row reads the latest supplied capabilities before emitting `onTransport`.

The optional blocked reason is the only menu caption. The remaining order is Show window, Open output folder, Notifications with a positive unread count, and Quit ExoSnap, with native separators. A normal tray-icon click requests the window. Right-click, the context-menu key or Shift+F10 opens the browser presentation. `active=false` removes it and closes its menu. The owner implements the requested side effects; notifications can clear unread state and open the panel through the existing notification state owner. The fixture does not claim to install an operating-system notification-area icon.

## Focused verification

`tests/native-recorder-controls.test.tsx` verifies immediate/delayed callback order, cancellation, hover timing, menu inclusion in the capture canvas, finalizing precision, scene menu order and captured payload, unavailable and stale requests, controlled metrics formatting, tray activation, always-present disabled transport rows and current capabilities. Stories exercise normal, compact, unavailable, countdown, preparing, finalizing, locked, expanded, paused and blocked states.

The authoring reconstruction evidence is separate: `tests/authoring-portability.test.tsx` generates the actual exported TSX, compiles it with TypeScript, evaluates its module against real project imports, renders its default component under a conflicting ambient scene and operates its original Record/Pause handlers. Set `AUTHORING_REPLAY_EVIDENCE_DIR` to retain the generated module, compiled module and assertion record.
