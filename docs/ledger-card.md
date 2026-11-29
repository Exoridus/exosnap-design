# LedgerCard and the synthetic Diagnostics session

`LedgerCard` is a reusable port of the principal `ExoLedgerCard.qml` behavior: a collapsed warning row expands into retained evidence, occurrence links, optional compensation and an independent log disclosure. Its caller owns the measurements and action outcomes. The Diagnostics example supplies a small deterministic session and connects the actions to real local navigation; it does not collect diagnostics from the computer.

## Native authority

The baseline is released ExoSnap 0.11.0 at **`cee33654a26bb10e3ad020e62f75e2c4756d337b`**. The [released-baseline reconciliation](../references/product-baseline.json) checked the component source; ExoLedgerCard.qml is unchanged from the imported QML. Historical captures and dated verification evidence retain their original provenance.

| Source                                                                                                                                                                                                                                                                                                            | Contract used                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| [ExoLedgerCard.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/ExoLedgerCard.qml)                                                                                                                                                                  | Card geometry, active/settled appearance, surrounding words, expansion and occurrence/log/fix signals                          |
| [ExoBadge.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/ExoBadge.qml) and [ExoChevron.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/ExoChevron.qml)                             | 20 px identity/status badges and log-disclosure chevron                                                                        |
| [DiagnosticsPage.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/DiagnosticsPage.qml)                                                                                                                                                              | Current-session placement, active cards initially expanded and callbacks                                                       |
| [SessionLedgerModel.cpp](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/SessionLedgerModel.cpp)                                                                                                                                                        | Stable row identity and first-seen ordering without rebuilding unchanged rows                                                  |
| [DiagnosticsAdapter.cpp](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/DiagnosticsAdapter.cpp)                                                                                                                                                        | Caller-formatted fragments, current active stretch, occurrence payloads, stopped-session projection and guarded action routing |
| [RecommendationEngine.cpp](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/diagnostics/RecommendationEngine.cpp) and [QuickApplication.cpp](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/QuickApplication.cpp) | Native diagnostic identifiers and `fix.audio.check_devices` as navigation to Audio settings                                    |

The pinned QML is the authority for this component. The portable Diagnostics recipe's description of ledger rows as `ExoIssueCard` does not override the actual `ExoLedgerCard` caller in the source.

## Component API

Import `LedgerCard` and its types directly from `src/components/LedgerCard.tsx`. The component does not depend on the synthetic session model.

Required props are `entryId`, `title`, `summary`, `active`, `count`, `firstSeenText`, `lastSeenText`, `worstText`, `budgetText` and `totalActiveText`. The time and measurement values are already formatted strings. The card composes them into the source's ledger line without calculating time, severity or a diagnostic verdict:

> 3× observed · first 12:00:04 · active for 2 s · worst 18.4 ms / 16.67 ms budget

Settled entries use `last …` instead of `active for …`. Empty first/last/worst fragments are omitted. The card's surrounding words follow the German/English locale; caller text remains exactly as provided.

Optional evidence props are `logExcerpt`, `compensation`, `fixId`, `fixLabel` and `occurrences`. An occurrence contains numeric `startMs` and displayed `text`; optional `endMs` and `worstText` preserve the adapter's richer data without requiring the card to interpret it. All displayed strings are rendered as text.

| Callback           | Payload                                      |
| ------------------ | -------------------------------------------- |
| `onExpandedChange` | Next expanded boolean                        |
| `onOpenAt`         | The selected occurrence's original `startMs` |
| `onShowInLog`      | The entry's stable `entryId`                 |
| `onAssistedFix`    | The supplied `fixId`                         |

Provide `expanded` and `onExpandedChange` for controlled disclosure, or `defaultExpanded` for local state. The inner log disclosure is independent and survives outer collapse/reopening and ordinary measurement updates. A fix action needs both an identifier and a nonblank label, avoiding an unnamed action button. The browser adapter rejects unsupported fix identifiers and ignores nonfinite seek values; finite negative seeks are clamped to zero.

## Drawing and keyboard behavior

The native implicit width is 400 px and the collapsed height is 44 px. The card can fill a caller's available width. It retains a 1 px warning outline and 14 px radius in every state. Active entries use `warningSurface`; settled entries use the ordinary surface even when expanded. Expanded content follows the 16 px horizontal and 12 px vertical insets, 4 px content gap and 14 px warning glyph.

The header includes the title, collapsed mono evidence line, a `now` badge while active, a `quiet` badge only when settled and collapsed, and the native identifier. Badges use the source's 20 px height, 10 px text and separate readable-text/indicator color roles. The log chevron uses the original geometry and a 140 ms CSS easing approximation; reduced motion disables that transition.

The browser uses a real header button and a separately labelled evidence region, allowing valid HTML with independent nested actions. Its accessible name includes the warning tone and title, its description is the ledger line, and `aria-expanded` communicates disclosure. Space toggles once per press; Enter is suppressed to match the native Rectangle's explicit Space handler. Collapsed cards have one Tab stop. Expanding reveals occurrence, log and fix controls without making their activation collapse the card.

This is a browser accessibility adaptation of the native whole-card checkable button. Browser focus drawing, font metrics, line wrapping and SVG rasterization are not established as equivalent to Qt.

## Bounded Diagnostics integration

`src/mocks/ledger.ts` supplies two explicit synthetic scenarios. The current fixture contains `rec.audio.degraded` followed by `rec.gpu.contention` in first-seen order. Measurements, times and log excerpts are fabricated examples; the UI labels the session as synthetic and its logs carry `[fixture]`.

The active audio entry exposes the native **Check audio devices** action with `fix.audio.check_devices`. It navigates to the local Audio tracks card and focuses an available control. It does not declare the fault repaired or change device state. A separately labelled **Simulate condition settling** control changes the fixture's active flag while preserving entry identity, count, order and disclosure. This separation follows the native distinction between an assisted navigation action and a later observation that a condition has gone quiet.

**Show in log** filters the local log view by the exact native entry ID and focuses the search field. Occurrence links pause the existing local Editor, seek to the requested milliseconds within its document bounds and focus the playhead input. They do not import or decode a recording. Returning to Diagnostics preserves the ledger model and controlled card expansion because AppShell owns that session state.

**Stop fixture session** retains both entries and freezes their active state. Its last-session presentation sorts budgeted worst/budget ratios before unbudgeted records, with stable ties, and opens the first card. It uses clock-formatted last-seen values and omits current-session compensation/fix fields, following the native stopped projection. Focus moves to the surviving Reset fixture control. Reset explicitly starts a new synthetic session.

The fixture's clock is a fixed 12.5-second example. It does not implement the native measurement cadence, threshold/debounce logic, occurrence acquisition, real session report or recording lifecycle. Existing healthy/degraded Diagnostics examples retain their previous local behavior.

## Stories and qualification

| Story ID                                   | Purpose                                                                                                               |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `components-ledger-card--live`             | Typed Controls for all evidence fields, synchronized expansion, visible callback outcomes and fixed state comparisons |
| `components-ledger-card--active-evidence`  | Expanded current evidence with occurrence, log and assisted-action examples                                           |
| `components-ledger-card--settled-evidence` | Expanded settled evidence using the plain surface                                                                     |
| `windows-diagnostics-ledger--current`      | Synthetic session with connected Logs, Editor and Audio settings actions                                              |
| `windows-diagnostics-ledger--after-stop`   | Frozen synthetic session with stopped ordering and optional-field suppression                                         |

Fourteen focused component, model and shell cases passed after observed red phases, including a regression for lost focus when Stop removed its triggering button. Both canonical Firefox workflows in `tests/ledger.spec.ts` passed on the first run, covering actual drawing and input, source-backed colors, serialized story args, independent disclosures, navigation, retention and scaled layouts. The [verification report](evidence/ledger-card-2026-11-29.md) records the results, three inspected candidate captures and exact tested build provenance.

The supplied active and after-stop native screenshots informed the card, but these two local window stories do not reproduce the complete `live-degraded-expanded` or `live-after-stop-expanded` Diagnostics families. The after-stop family remains reference-only. The live-degraded-expanded family retains its earlier partial healthy/degraded fixture route; these new ledger stories do not replace or qualify that route. Component support does not establish native pixel equivalence, live probes, OS repairs, media handling or human visual acceptance.
