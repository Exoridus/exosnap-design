# Product implementation and evidence coverage

Current follows released **ExoSnap v0.11.0 / `cee33654a26bb10e3ad020e62f75e2c4756d337b`**. The supplied native captures remain historical evidence from `69a17774178de752f59305330ba05a3a8ec08a8a`. [Baseline reconciliation](../references/product-baseline.json) compares 173 source files: 143 of 145 QML items are unchanged; AppShell, DiagnosticsWorkspace and QuickApplication.cpp changed. Released Windows execution has not been performed in this browser environment.

## Catalogued, implemented and available

| Evidence layer                           | Count | Meaning                                                                                    |
| ---------------------------------------- | ----: | ------------------------------------------------------------------------------------------ |
| Native QML inventory                     |   145 | 47 shared controls, 87 surface components, 11 screens; released path and SHA-256 preserved |
| Prepared reference compositions          |   614 | Evidence/configuration records, all visually unqualified                                   |
| Native scenario families                 |   219 | Appearance/locale/viewport variants grouped by native scenario                             |
| Registered native application scenarios  |   171 | Native capture-harness records; 161 have successful screenshot evidence                    |
| Native PNG metadata                      | 1,496 | Supplied screenshot identities, hashes and dimensions                                      |
| Public native PNGs                       |    14 | Reviewed, unchanged originals; private machine-bearing captures remain excluded            |
| Reviewed assets                          |    83 | Six fonts, 59 glyphs, 17 brand SVGs and one source-derived recording-review fixture        |
| Local deterministic presets              |   215 | Explicit browser initializers, including useful additional local fixture cases             |
| Native families with a local preset      |   176 | Explicit family-to-initializer mapping, with bounded implementation notes                  |
| Native families remaining reference-only |    43 | No corresponding native-state initialization is claimed                                    |

The 215 local presets include 172 unique presets linked by native families. Some families share one correct initializer; additional presets exercise browser-only fixtures. These relationships do not mean 176 native-equivalent states.

[Component coverage](../references/component-coverage.json) is the single detailed mapping. Its principal-contract classification changed from 15 implemented / 12 composed / 91 partial / 27 not implemented to:

| Native role       | Implemented principal contract | Shared composition | Partial | No active counterpart claimed |   Total |
| ----------------- | -----------------------------: | -----------------: | ------: | ----------------------------: | ------: |
| Shared control    |                             19 |                  6 |      22 |                             0 |      47 |
| Surface component |                             17 |                  5 |      59 |                             6 |      87 |
| Screen            |                              0 |                  0 |      11 |                             0 |      11 |
| **Total**         |                         **36** |             **11** |  **92** |                         **6** | **145** |

**Implemented** means a reusable counterpart exists for the principal semantic contract, with explicit bounded differences. **Composed** means shared components represent the native assembly. **Partial** means a material native behavior, property or drawing rule remains absent. These statuses are not visual acceptance levels; **all 145 items remain `not-qualified` visually**.

The six entries without an active counterpart are explicitly explained, rather than treated as missing released UI: `RecordingClipPanel` is disabled by the released C++ capability; three Updater helpers and two legacy Settings audio rows are not instantiated by the released windows. OS-native file-dialog boundaries remain partial, with labelled deterministic choices. Preview metrics are explicitly a benchmark-harness surface.

## Actual reusable and interactive coverage

### Development Target extension

The 26 v0.12 proposed states in `src/targets/developmentReference.ts` are separate from the released preset ledger and its counts above. [The development inventory](../references/development-v012.json) pins inspected `next` source files without replacing Current or historical captures. These Targets reuse the existing components/reducers. Their model, component and production-browser tests are in `tests/v012-*`; portable TSX is compiled through the same export suite as existing designs. [Actual browser evidence and a downloaded Target bundle](evidence/v012-product-targets-2026-12-02/README.md) retain their qualified implementation commit and review conditions.

| Area                  | Added development coverage                                                                                                               | Bounded simulation                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Setup / Updater       | Scope, missing runtime, external owner, permission refusal, protected finishing and safe retry                                           | No installation, OS consent or package verification executes        |
| Editor project        | Immutable save snapshot, disk conflict/failed write/cancel, stale-operation rejection, retained recovery, validated relinking            | In-memory fixture disk and deterministic candidate files            |
| Multi-track editing   | Source-derived linked operations, revision-checked track reviews, completed numeric edits                                                | Synthetic media and mixing evidence                                 |
| Recording recovery    | Worker cancellation settlement, retained failures/cancellations, retry and confirmed deletion                                            | No real artifact recovery or resumed capture                        |
| Diagnostics companion | Optional permission policy, starting/running/stopping, missing/declined/failed states and independent sample availability                | Scripted outcomes; no elevated process or kernel trace              |
| Authoring             | Bundled proposals, undoable named states, strict provenance, protected invalid scenes, preserved numeric drafts and keyboard panel focus | Same version-1 documents, storage keys and replay/export components |

The native project and recovery contracts inspected at `next` can already exist in the released source. These additions describe completed browser behavior, not an assertion that all contracts originated in v0.12. All component visual qualification statuses remain unchanged. Shared primary buttons also retain the native accent-ink foreground during pointer hover; the inspected `ExoButton.qml` hash is identical at the released and development revisions. This corrects a browser contrast bug without changing the accepted source baseline.

The [2026-12-03 independent review corrections](v012-review-corrections-2026-12-03.md) address stretched Setup command glyphs, visible-label accessibility mismatches, invalid notice roles, Fit-dependent installer height, and mismatched portable canvas dimensions. Regression coverage includes custom 640 × 420 proposals at desktop and phone host widths, live replay transitions inside a fixed authored canvas, and both-theme whole-document scans of the affected states. These corrections preserve the released source pin, existing Current document, all historical evidence and every native visual qualification status.

### Released reference

| Area               | Implemented scope                                                                                                                                                                                                                                                                                                                    | Representative maintained tests                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Shared controls    | Existing field/menu/focus contracts plus native recording split/action/source controls, source picker, preview chrome, context menu, visual settings form, audio routing/track/details controls and controller options                                                                                                               | `native-recorder-controls`, `record-dock-controls`, `record-preview-chrome`, `gamepad-overlay-*`, `visual-settings`, `components-*` |
| Recorder           | Display/window/region picker, countdown, preparing/finalizing fixtures, recording/pause/review, source confidence, live toggles, webcam/controller placement with pointer draft/release/cancellation, context actions, review playback and seek                                                                                      | `recorder`, `recorder-source-picker`, `recorder-review`, `record-scene-overlay`, `recorder-native.spec`, `source-confidence.spec`   |
| Editor             | Media tabs, multi-stream insertion, project save/recovery guards, linked timeline operations, trim/split/snap/ripple, track state, animations, gain envelope, monitor mix, crossfade, export progress/retry/cancel                                                                                                                   | `editor`, `editor-parity`, `editor-surfaces`, `editor-number-ownership` and their browser suites                                    |
| Settings           | Released defaults and codec-dependent visibility, standard/Expert sections, validated built-in/user presets and routing export/import, hotkey conflicts, active/next-recording distinction, webcam preview/settings, output/appearance/presence/overlay controls, unchecked update results and independent package-manager ownership | `settings-source-contracts`, `settings-parity`, `settings-presets`, `settings-updates`, `settings-native.spec`, `number-field.spec` |
| Diagnostics / Logs | Source-shaped overview/in-depth sections, resource/device/self-test fixtures, reference rows, retained session ledger, log filters and support JSON                                                                                                                                                                                  | `diagnostics-surfaces`, `diagnostics-parity.spec`, `ledger-*`, `application.spec`                                                   |
| Auxiliary          | Setup and Updater decisions/progress/failure/recovery, source-picker scrim, recording review, quick controls, countdown/HUD, crash/notes/recovery cards, region geometry, tray and notification examples                                                                                                                             | `auxiliary-native`, `auxiliary-native.spec`, `region`, `region.spec`, `notifications-*`                                             |
| About              | Metadata rows, release identity, build-state examples and actual clipboard/fallback details                                                                                                                                                                                                                                          | `about`, `settings-native.spec`                                                                                                     |
| Design workspaces  | Current isolation, Lab editing and persistence, separate Targets, destination-scene restoration, safe imports and readable TSX replay                                                                                                                                                                                                | `authoring-workspaces`, `authoring-persistence`, `authoring-portability`, `inspector-*`                                             |

Each table entry names a test family, not a promise that every native contract has been exercised. Browser tests operate real controls and downloaded files. The generated TSX reconstruction test compiles and renders the actual exported module, then invokes its preserved product callback. PNG tests decode the actual download, inspect dimensions and glyph pixels, verify menu retention and exercise resource failure/retry.

The [2026-12-01 native coverage review](evidence/studio-qualification-2026-12-01/native-coverage.md) pins the Recorder draft/commit/cancel, Settings update-ownership and auxiliary log-cause corrections to exact released source files and hashes. The focused Recorder/Settings checkpoint passed 12 tests in two files; the auxiliary file subsequently passed with three log-cause assertions. These bounded fixes leave the affected component classifications partial and all visual qualification statuses unchanged. The [integrated qualification report](evidence/studio-qualification-2026-12-01/README.md) records actual unit/browser results, before/after evidence and outstanding acceptance.

## Visual comparisons and qualification

Actual browser captures have been inspected across dark/light, German/English, native minimum and regular desktop sizes. Recorder, Settings and About have same-size automated comparisons against supplied native captures; auxiliary, Editor, Diagnostics and shared controls have representative geometry and interaction captures. [Comparison evidence](evidence/released-parity-2026-11-29.json) records hashes, conditions and measurements without publishing unreviewed reference pixels.

The full 1280 × 800 dark/German Recorder comparison has mean absolute RGB error **2.41 / 255** and **2.48%** of pixels differing by more than 16 in any RGB channel. The matching Settings format-card region has mean absolute RGB error **4.44 / 255**, with **4.95%** above that channel threshold. These are descriptive measurements of those actual pairs, not similarity scores, universal thresholds or native acceptance. Qt/Chromium rasterization, fixture values, source revisions and larger untested areas matter.

Corrections found through visual inspection include native Recorder dock sizes/preview insets, an invisible controller wrapper consuming 16 pixels, source-picker scrim bounds, auxiliary card/window sizes, Settings columns/control slots and the persistent webcam preview frame. The browser uses source fonts and glyphs. Remaining known differences include:

- Native system picker/dialog/chrome behavior and Windows rendering have no runtime verification here.
- Device and media fixtures differ from private native machine data; controller art and real webcam/media frames are not reproduced.
- Native popup placement, scrollbars, truncation, source-picker card/gutter details, some report-card heights and About metadata alignment remain imperfect.
- Editor waveform/thumbnail/media rendering and several transient pointer-preview states are still approximations.
- Source-shaped Settings/Diagnostics panels do not cover every hardware-dependent warning, provider or assisted-repair branch.

No new screenshot was invented or represented as native. None of the supplied archives was published wholesale.

## Explicit remaining coverage

The 43 reference-only families are searchable in [scenario support](../references/scenario-support.json). They include four transient Editor preview states; expanded HUD/toast/close-guard/preset dialogs; some Recorder scene/controller menu and recovery/preparing/finalizing capture compositions; About copy-progress/copy-success; and full-page Settings capture families. A related control or fixture may now exist, but a family remains reference-only until its exact initializer and state are supported.

All 11 screens remain partial because native asynchronous services, filesystem/device behavior and the entire state matrix are not implemented. Local webcam/controller placement is currently view-local. Portable designs preserve deterministic scenes and authored modifications, not arbitrary live Editor documents or media sessions. PNG export targets same-origin DOM/SVG in Chromium; TSX exports repository-native replay, not arbitrary React decompilation. Reparenting is bounded to added Lab nodes and compatible registered containers.

Updater Open log now shares the failure explanation used by Details, so declined UAC approval and unconfirmed-install verification no longer acquire an unrelated MSI 1603 cause. Auxiliary unit checks cover both updater causes and the unchanged Setup 1603 fixture; real process-log access remains absent. The native coverage review records the exact source evidence and the independent appearance, scene, viewport, presentation-scale and workspace dimensions.

## Reproduce verification

Run `npm run check`, `npm test`, `npm run verify:references`, `npm run build` and `npm run test:browser`. The verifier checks all mappings, declared source hashes, imported assets, public samples, scene identities and literal native provenance. Run `scripts/compare-native.mjs` on actual equivalent captures for numeric evidence; inspect the images as well.

The current completed gate counts, reviewed checkpoint and deployment result are recorded in [CONTINUATION.md](../CONTINUATION.md). Historical evidence under `docs/evidence/` retains its original revision and must not be attributed to a later implementation. Publishing uses the existing qualify/deploy/verify-public workflow and checks clean source identity plus both native and capture baselines.
