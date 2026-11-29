# Notification bell and hub verification

The reusable bell and retained history follow the pinned `NotificationBell.qml`, `NotificationHub.qml`, policy, entry model and adapter at native revision **`69a17774178de752f59305330ba05a3a8ec08a8a`**. The shell now uses these components and records completed simulated recordings as retained `Saved` entries. See [notifications.md](../notifications.md) for the API, source links, policy and local action boundaries.

## Observed results

**Twenty reducer, component and shell tests passed. Three real Firefox workflows passed across the initial run and one focused retry.** No runtime or timeout change was made for the retry.

| Browser workflow                                                                                                                                                | Observed result                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Empty and populated native hub geometry, urgency, keyboard/outside dismissal, focus, both appearances and 50% scale at 860 × 700                                | Passed in the initial run, 7.3 seconds                                        |
| Record → pause → resume → stop, a retained read Saved entry, Editor navigation, local folder-action explanation, focus return and a second retained recording   | Passed in the initial run, 3.5 seconds                                        |
| Tab traversal beyond the initially mounted rows, measured scroll end across 120 entries, oldest action/read state, retained count and reopen scroll restoration | Passed in the focused retry, 8.7 seconds; 11.3 seconds including runner setup |

The first workflow measured a 40 × 40 bell, a 380 × 190 empty hub and a 380 × 460 populated hub. It checked right alignment and the 4 px logical gap, followed by a rendered 190 px width and 2 px gap at 50% preview scale. The native seven-event fixture starts with six unread entries; Mark all read retains all seven, dismissal retains six, and Clear all leaves the empty hub open and focused. No page errors were observed by that workflow.

The second workflow exercised the actual Recorder reducer and AppShell integration. Only a real Stop transition created the saved result. Edit navigated to the existing Editor without deleting the entry, navigating back retained the history, and a later recording created a distinct second entry. Show in folder explicitly said that no file had been created. Closing that local dialog returned to the hub's primary focus target.

## Initial failure and measured diagnosis

The initial long-history test assumed that one `wheel(0, 200000)` event would reach the bottom. Firefox normalized that input to approximately one viewport. The saved failure screenshot showed ordinary scrolling through the first records rather than missing or evicted history.

A diagnostic run measured the scroll container and mounted positions:

| Point                           | `scrollTop` | `scrollHeight` | `clientHeight` | Mounted positions |
| ------------------------------- | ----------: | -------------: | -------------: | ----------------- |
| Initial                         |           0 |         15,144 |            367 | 1–8               |
| After one oversized wheel event |         331 |         15,063 |            367 | 1–11              |
| True end after repeated input   |      11,752 |         12,119 |            367 | 114–120           |

The total height decreased as previously estimated rows acquired their measured heights. At the end, `scrollTop + clientHeight` exactly matched `scrollHeight`; the oldest entry remained actionable and the model retained all 120 records.

The canonical test now uses a bounded series of real wheel inputs until that measured end. It retains the oldest-entry, action, unread-count and reopen assertions, adds a viewport assertion, and verifies that real Tab traversal passes beyond the initially mounted range. It does not set the DOM scroll position directly. The runtime, model, row-windowing implementation and existing test timeout were unchanged.

The initial failure trace and screenshot were preserved before the focused rerun. Their trace digest, measured diagnostic and successful retry are recorded in the [evidence manifest](notification-hub-2026-11-29.json). This is qualification across two runs, not a claim that the initial three-test invocation was entirely green.

## Candidate captures

All three PNGs were captured from the actual application viewport and visually inspected. They use German, aqua accent, a 1280 × 800 logical viewport and 100% preview scale. The empty state shows its heading and centered explanatory text. The populated states show a read Saved row followed by unread WindowCaptureStalled and LowStorage rows, their tone glyphs, timestamps and action links. Longer history scrolls within the fixed panel.

| Candidate            | File                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| Empty, dark          | [notification-empty-dark-1280x800-candidate.png](notification-empty-dark-1280x800-candidate.png) |
| Seven entries, dark  | [notification-many-dark-1280x800-candidate.png](notification-many-dark-1280x800-candidate.png)   |
| Seven entries, light | [notification-many-light-1280x800-candidate.png](notification-many-light-1280x800-candidate.png) |

Native screenshots informed the geometry and fixture, but no native PNG is republished in this evidence. The browser candidates are not an accepted pixel match. Font rasterization, tooltip/focus rendering, DOM list measurement and fixed UTC timestamps remain documented differences.

## Routing and provenance

The two existing native workflow families now point to their dedicated shell stories:

| Native family                                  | Local scenario          | Story                          |
| ---------------------------------------------- | ----------------------- | ------------------------------ |
| `Record workflow/record_notification-hub`      | `notification-hub`      | `windows-notifications--empty` |
| `Record workflow/record_notification-hub-many` | `notification-hub-many` | `windows-notifications--many`  |

Both remain visually `not-qualified`. NotificationBell and NotificationHub component coverage remains conservatively `partial`, with their actual reusable exports and source files. The older Auxiliary Notice gallery and synthetic 120-entry example are not promoted to native hub capture families.

The routing regression was observed failing before the two metadata entries were updated. All **11 scenario-routing cases** then passed, and reference verification passed **5,849 integrity checks**. The updated catalogue contains 51 local presets, 53 families with a local preset and 166 reference-only families, preserving all 219 native families and 614 compositions. Routing metadata was added after the browser build; it was validated by these source/routing checks, while browser workflows navigated directly to the dedicated stories.

The browser run used Playwright 1.63.0 with cached Firefox build 1543 against the local production Storybook server. The canonical spec remains in `tests/notifications.spec.ts` with the repository's normal Playwright import and deployment-prefix-safe routes. The compatibility copy changes only that import.

The build manifest records parent commit **`569a21dd546915e3c457485a2317cf87c387452c`**, `sourceDirty: true`, and build time **`2026-11-29T07:09:30.988Z`**. It includes the uncommitted Notification, source-confidence and compact-header changes after that parent. It must not be described as a capture of the clean parent commit. The adjacent JSON preserves the exact build manifest, implementation/test digests, 49 built JavaScript/CSS asset digests and PNG hashes.

This qualification covers the local browser session. It does not establish desktop notification delivery, native toast scheduling, real recording media import, filesystem actions, recovery work, persistent notification storage or human visual acceptance.
