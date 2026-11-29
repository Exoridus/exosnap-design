# Native titlebar navigation candidate

The two canonical navigation browser workflows passed against the current production build: **2 passed, 0 failed in 11.3 seconds**. This is a bounded check of measured branding, destination layout, keyboard behavior and window-control bounds. It is not native pixel acceptance.

The candidate is a working-tree follow-up to `569a21dd546915e3c457485a2317cf87c387452c`. That base commit does not contain all changes shown here. The [manifest](native-navigation-2026-11-29.json) records the exact relevant source and built-asset hashes, with snapshot SHA-256 `45ebdbbb67362c4f95306301daa479cb2d5805b412f4292b65b2f1315c4eeccd`. Those hashes were checked again after the browser run. The native authority remains ExoSnap 0.11.0 at `69a17774178de752f59305330ba05a3a8ec08a8a`.

## What changed

`AppShell.qml` computes the complete titlebar width demand before deciding whether the original wordmark can remain visible. The browser now uses actual logical DOM widths for the original brand, both-weight navigation labels, source readouts, status, notification bell, window controls and spacing. This responds to locale, recording state and available width without a single branding breakpoint.

The original brand stays intrinsically laid out within a clipped viewport, so hiding the wordmark does not change the full-width measurement used for the next decision. Compact mode preserves the 18 px mark and removes the 56 px wordmark, its 8 px internal gap and 24 px end space: **88 px released**. This prevents a compact/expanded measurement feedback cycle. The observer performs an initial measurement, disconnects when the shell is closed and tolerates environments without `ResizeObserver`.

Navigation reserves the wider of the normal and selected label weights. Arrow keys move focus; Space and Enter activate a destination. Focus and selection changes reveal the relevant item inside a constrained strip. Measurement spans are hidden from accessibility, and the visible destination is the button's accessible name.

The window controls retain their native 46 × 40 px cells. Their normal glyph color now uses `textSecondary` directly; Close hover uses `error` and `errorInk`, and the minimize line is 7 px wide. Paused status now resolves the native derived color role in both themes.

Authorities: [AppShell.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/AppShell.qml), [ExoNavTab.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoNavTab.qml), [WindowChromeButton.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/WindowChromeButton.qml) and [ExoStatusPill.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoStatusPill.qml). Their source hashes are retained in the manifest.

## Executed checks

| Browser case                  | Result and scope                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Native titlebar               | Passed in 7.5 s. Full branding at 1280 px; German recording compaction at 860 and 1000 px; exactly 88 px released; all five destinations fit; selected widths remain stable; arrow focus and Space activation; visible confidence readouts and bell; 46 × 40 px Close and window controls within the desktop bounds; native paused colors in dark and light. |
| Constrained shared navigation | Passed in 1.5 s. A documented 180 px fixture genuinely overflows. ArrowLeft wraps focus to the final destination and reveals it without activating it; Space activates it. ArrowRight wraps to the first destination and returns scroll to zero; Enter activates it.                                                                                         |

The second case uses the shared `Tabs` implementation inside the existing `patterns-native-compositions--navigation` story. Its accessible navigation name is distinct from the original neighboring pattern. It does not incorrectly depend on overflow in the repaired minimum-width application titlebar.

Eight focused unit cases also passed across the compact-width decision, navigation semantics and original Brand behavior. The canonical browser spec is `tests/navigation.spec.ts`. Local execution used the available Firefox build 1543 with its matching Playwright 1.63.0 runner; the project dependency remains 1.65.1. The temporary spec changed only the runner import, and reversing that substitution reproduced the canonical file exactly. Assertions and timeouts were unchanged.

## Reviewed capture

![German light titlebar at the minimum 860 × 700 window size](titlebar-compact-light-de-860x700-candidate.png)

The saved capture shows all five German destinations, the original compact mark, source-confidence readouts, paused status, notification bell and the three window controls inside the 860 px titlebar. The screenshot was taken after the recording layout checks and pause action, with the light appearance and aqua accent. Its SHA-256 is `49b2003acb07203ddc2e9432e65d869421cc229d8149c41f001ed34f2ea65d0d`.

## Remaining boundary

Browser text measurement and SVG rasterization remain distinct from Qt, especially across device scales. Native edge fades, vertical-wheel-to-horizontal routing, desktop hit testing and Windows Snap Layouts are not implemented by this correction. Exact native restore-glyph drawing is also outside its scope. The capture is a browser candidate, not an unchanged native screenshot, and does not establish visual equivalence or human acceptance.
