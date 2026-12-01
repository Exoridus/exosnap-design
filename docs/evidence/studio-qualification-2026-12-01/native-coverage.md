# Native coverage and provenance — 2026-12-01

The consolidation retains both candidates’ bounded product corrections: Recorder overlay transactions, Settings update ownership, installer failure details, preset-name keyboard submission, explicit Logs empty/long scenes and separate source/capture labels. The affected components remain **partial**, and all native visual qualification statuses remain unchanged. The [main evidence index](README.md) separates current-head review captures from both byte-preserved historical audits.

## Authority and evidence boundaries

| Identity                        | Exact revision                             | Meaning                                                           |
| ------------------------------- | ------------------------------------------ | ----------------------------------------------------------------- |
| Accepted native product         | `cee33654a26bb10e3ad020e62f75e2c4756d337b` | Released ExoSnap v0.11.0 source used for this review              |
| Supplied native captures        | `69a17774178de752f59305330ba05a3a8ec08a8a` | Historical screenshot evidence, retaining its original provenance |
| Design candidate starting point | `7249023849b053b51e8525f30b520d1ffcd8bfd0` | Compact-toolbar follow-up from which this candidate began         |

Native files were read with `git show` at the accepted revision. No authority was inferred from the native working tree or a moving branch, and no native repository files or refs were changed. The [baseline reconciliation](../../../references/product-baseline.json) records 173 compared source files, including 145 QML files. Of those QML files, 143 are unchanged between the capture and release revisions; `AppShell.qml`, `DiagnosticsWorkspace.qml` and `QuickApplication.cpp` are the three changed source files overall. Historical images are not released-build execution evidence.

The [component ledger](../../../references/component-coverage.json) still contains **36 implemented principal contracts, 11 composed, 92 partial and 6 without an active counterpart**. All 11 screens remain partial; all 145 components and 614 reference compositions remain visually `not-qualified`. The [scenario ledger](../../../references/scenario-support.json) has 215 local presets, with 176 of 219 native families explicitly linked and 43 reference-only. These counts describe mappings and bounded behavior, not native-equivalent states.

### How to read the classifications

| Term                      | Evidence required and limit                                                                                                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Faithful bounded contract | A specific semantic rule matches pinned source and is exercised by an appropriate test. This is a description of that rule, not a new whole-screen coverage status.                       |
| Partial                   | A counterpart exists, but material native behavior, properties, services or drawing rules remain absent.                                                                                  |
| Approximation             | The browser intentionally substitutes deterministic fixtures, synthetic media, browser layout or simulated progress for native behavior. It can still support useful interaction testing. |
| Missing active behavior   | A released, enabled behavior has no counterpart. This must be distinguished from source files that are disabled or unused in the release.                                                 |
| Reference-only            | Evidence/configuration is catalogued without an exact local state initializer. A related control does not by itself satisfy that family.                                                  |
| Visually unqualified      | Browser interaction, compilation and source inspection cannot establish native pixel parity. Equivalent released Windows captures and visual review remain necessary.                     |

## Preserved source audits

The [original #1 audit](original-pr1/docs/evidence/studio-qualification-2026-12-01/native-coverage.md) preserves the complete catalogued-file hash comparison, preset/Logs contracts, narrow-layout captures and remaining behavior gaps. The [original #2 audit](original-pr2/docs/evidence/studio-qualification-2026-12-01/native-coverage.md) preserves Recorder, update-ownership and installer findings. Their original runtime/test/capture declarations remain historical; the [consolidation record](../../studio-consolidation-2026-12-01.md) identifies current integrated verification.

### Preset names and Logs retained from #1

The existing preset-name dialog focuses its field, submits validated Enter input, retains invalid or duplicate names and respects the recording lock, following the released [SettingsPresetNameDialog.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/SettingsPresetNameDialog.qml). Existing shared controls and name validation remain.

Logs empty and long-message scenes have explicit deterministic initializers. Category wrapping prevents the long category from crossing into the message column, and filtering/copying retain the whole fixture message. Copy is disabled without visible rows, matching the bounded released [LogsPage.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/LogsPage.qml) contract. The original source audit and screenshots preserve exact fixture authority and observed results. Live streaming/native services remain outside the browser simulation.

## Confirmed product corrections

### Recorder: draft, commit and cancellation

The released [RecordWebcamOverlay.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/RecordWebcamOverlay.qml) keeps `draftRect` local while a pointer or resize grip is active. Its release handlers emit `rectRequested`; cancellation does not commit. The native [tst_RecordWebcamOverlay.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/tests/tst_RecordWebcamOverlay.qml) checks a single request per gesture and retention of the completed resize.

[RecordSceneOverlay.tsx](../../../src/components/RecordSceneOverlay.tsx) now renders a local draft, commits once on pointer release, and rolls back on pointer cancellation or capture loss. Becoming noneditable also discards an unfinished gesture. Capture is released on the actual frame or grip that owns it. This fixes the previous publication of intermediate geometry and the loss of cancellation semantics. Synthetic overlay contents, view-local placement and native geometry differences remain outside this correction.

### Settings: update result and installation ownership

The released [SettingsAdapter.cpp](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/SettingsAdapter.cpp) derives `updateManaged()` from distribution policy independently of the current check result. Its `unchecked` branch deliberately has no success subtitle. [SettingsUpdatesSection.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/SettingsUpdatesSection.qml) shows manager guidance from that independent property.

[SettingsSections.tsx](../../../src/windows/settings/SettingsSections.tsx) and [settings.ts](../../../src/mocks/settings.ts) now begin unchecked, show success only after the simulated check completes, and retain package-manager guidance through checking, success, failure and retry. [presetCodec.ts](../../../src/windows/settings/presetCodec.ts) preserves installation ownership and the check result when recording presets are applied. The pending check timer is cancelled on unmount. The browser check still completes from a deterministic timer; native discovery, availability, download, staging, installation and the full distribution-policy matrix remain partial.

### Updater: consistent synthetic failure explanations

The released [updater fixture](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/apps/updater/main.cpp) initializes `repair-failed` with `FailureCase::UacDeclined` and `unknown` with `FailureCase::VerifyInstallFailedMsi`. Browser Details already followed those causes, but Open log always displayed the unrelated fixed Windows Installer error 1603.

[InstallerWindow.tsx](../../../src/windows/auxiliary/InstallerWindow.tsx) now shares the existing failure explanation between Details and the synthetic Open log response. The repair fixture retains Windows approval guidance; the unknown-install fixture retains its verification explanation; the Setup failure fixture still reports 1603. Three [auxiliary unit cases](../../../tests/auxiliary-native.test.tsx) exercise both visible actions and verify that the two updater cases do not acquire an MSI 1603 cause. That test file passed in the integrated unit run. This correction changes simulated explanatory text; it does not add native process-log access or installer execution.

### Correction checkpoint

The focused command below passed **12 tests in 2 files** after the corrections. The new cases had failed before their respective fixes. This is the correction checkpoint, not a substitute for the final candidate's integrated gates.

```sh
npx vitest run tests/settings-updates.test.tsx tests/record-scene-overlay.test.tsx --maxWorkers=1
```

[Overlay tests](../../../tests/record-scene-overlay.test.tsx) cover bounded geometry, keyboard actions, move/resize drafts, one release commit, cancellation, capture loss and locking. [Update tests](../../../tests/settings-updates.test.tsx) cover unchecked initialization, retained ownership, retry, unmount and preset changes. The subsequent auxiliary file passed with the three log-cause assertions above. Real-pointer and Settings browser regressions were added to [recorder-native.spec.ts](../../../tests/recorder-native.spec.ts) and [settings-native.spec.ts](../../../tests/settings-native.spec.ts); their final integrated results and overall gate counts are recorded separately.

The exact native bytes used for these decisions and the retained limitations are:

| Native path at the accepted revision                 | SHA-256                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| `app/quick/ExoSnap/Quick/RecordWebcamOverlay.qml`    | `fb3fd8ccbe1b1d80b85cf9906a5507b6d6c5954e08b86ad8d6ce27e61af2ac30` |
| `app/quick/tests/tst_RecordWebcamOverlay.qml`        | `de78b117718c35f9519745aeec85879d8b5b9f7734d9a400fb31b5fa052c9621` |
| `app/quick/ExoSnap/Quick/SettingsUpdatesSection.qml` | `be962b881fac8dc80ce0a79add60656f8a300e9f28d5a2666ba8526af391739b` |
| `app/quick/ExoSnap/Quick/SettingsAdapter.cpp`        | `d97888ada853fd16fab79207d5e1d7138e6909d060d84fd77a74f9002df6b167` |
| `app/models/RecordingCapabilities.h`                 | `3a793deef441b97797d16685864fb2068d334988dd50a8a4c8d9b2723e1d96ee` |
| `apps/updater/main.cpp`                              | `318d86175c0a6303b970b9c23df44e7a793ce93ad0fc39e6edb478d3b832dc36` |

## Important product journeys

All native paths in this table are relative to the accepted revision above. The component ledger retains each file's hash and detailed scope; no row below promotes a screen to complete.

| Journey and native authority                                                                                   | Current counterpart and useful behavior                                                                                                                                                          | Remaining boundary                                                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Recorder — `app/quick/ExoSnap/Quick/RecordPage.qml`, `RecordWebcamOverlay.qml`                                 | `src/windows/Recorder.tsx`, `src/components/RecordSceneOverlay.tsx`: source selection, countdown, recording/pause/review, toggles, placement and completed pointer gestures                      | Partial. Capture, encoding, device measurements and real files are simulated; scene contents and some transient/menu compositions remain approximate or reference-only.                         |
| Editor — `app/quick/ExoSnap/Quick/EditPage.qml`, `EditExportPanel.qml`                                         | `src/windows/Editor.tsx`, `src/windows/editor/EditorExportPanel.tsx`: media insertion, timeline editing, trim/split/snap/ripple, animation/gain, project guards and export progress/cancel/retry | Partial. Real media drawing/encoding, spacers, the full pending-range and gesture-preview matrix, destination chooser and complete preparing/cancelling lifecycle remain absent or approximate. |
| Settings — `app/quick/ExoSnap/Quick/SettingsPage.qml`, `SettingsUpdatesSection.qml`, `SettingsAdapter.cpp`     | `src/windows/Settings.tsx`, `src/windows/settings/`: defaults, codec visibility, routing, hotkeys, presets, active/next-recording distinction and independent update ownership/result            | Partial. Hardware/provider matrices, native file dialogs and complete updater services remain fixture boundaries.                                                                               |
| Diagnostics / Logs — `app/quick/ExoSnap/Quick/DiagnosticsWorkspace.qml`, `DiagnosticsPage.qml`, `LogsPage.qml` | `src/windows/diagnostics/DiagnosticsWorkspace.tsx`, `src/windows/Auxiliary.tsx`: overview/in-depth fixtures, retained ledger, log filters and synthetic support JSON                             | Partial. Native probes, elevation, self-tests, repairs, process logs and native support ZIP behavior are simulated or absent. Historical workspace captures predate the accepted source change. |
| Setup — `apps/setup/quick/SetupMain.qml`                                                                       | `src/windows/auxiliary/InstallerWindow.tsx`: installation/management/removal decisions, cancellation confirmation, protected progress and success/reboot/failure presentations                   | Partial. Windows Installer, permissions, filesystem changes, launch and reboot are simulated. Source review does not certify every terminal branch.                                             |
| Updater — `apps/updater/quick/UpdaterMain.qml`, `apps/updater/main.cpp`, `apps/updater/UpdaterController.cpp`  | `src/windows/auxiliary/InstallerWindow.tsx`: available/download/ready/install/verify/repair flows, recovery presentations and consistent Details/log failure causes                              | Partial. Native verification, staging, installation, rollback and process-log access do not run.                                                                                                |

The six ledger entries without counterparts do not represent six missing enabled release features. [RecordingCapabilities.h](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/models/RecordingCapabilities.h) fixes `kRecordingClipsAvailable=false`; `RecordingClipAdapter.cpp` exposes this and `RecordTransportDock.qml` gates the panel. `SettingsAudioSourceRow.qml` and `SettingsAudioTrackLedger.qml` are not instantiated by the released Settings window, which uses `AudioRoutingPanel` through `SettingsAudioSourcesSection.qml`. `UpdaterGlyph.qml`, `UpdaterRing.qml` and `UpdaterStepList.qml` are not instantiated by released `UpdaterMain.qml`. `PreviewMetricsOverlay` is a benchmark-only surface. The two Settings file-dialog wrappers remain explicitly partial native-file boundaries.

## Independent configuration and evidence dimensions

| Dimension                | Source contract                                                                                                                                                                                                                                                                                                                | What it does not establish                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Appearance and language  | [theme.tsx](../../../src/tokens/theme.tsx) provides dark/light, aqua/sky/violet/magenta and de/en independently through shared components.                                                                                                                                                                                     | Checking one combination does not qualify every theme/accent/locale combination.                                                                        |
| Product scene            | [ScenarioComposition.tsx](../../../src/workflows/ScenarioComposition.tsx) resolves an explicit surface and deterministic scenario through shared product windows; [composition.ts](../../../src/inspector/composition.ts) distinguishes product, Workshop and custom compositions.                                             | A scenario label or related manual interaction does not make a reference-only initializer implemented.                                                  |
| Logical width and height | [DesignDocument](../../../src/inspector/types.ts) stores numeric dimensions separately from appearance. [format.ts](../../../src/inspector/format.ts) accepts width 240–4096 and height 120–4096; restoration applies the destination's floor, 860 × 700 for application windows and 240 × 120 for auxiliary product surfaces. | A narrow browser viewport is not a request to shrink the native application below its logical minimum.                                                  |
| Presentation scale       | [viewport.ts](../../../src/workflows/viewport.ts) accepts Fit, 50%, 75%, 100% and 125%. Fit is capped at 100% and floored at 10%; [Workbench.tsx](../../../src/workflows/Workbench.tsx) applies scale separately from logical dimensions.                                                                                      | Scale, comparison mode and Edit mode are workspace controls, not `DesignDocument.globals`. Visual zoom does not change the stored layout size.          |
| Workspace and simulation | Workbench restores scene/appearance/dimensions together and resets runtime at explicit workspace/restore boundaries. Design globals contain only theme, accent, locale, width and height.                                                                                                                                      | Documents do not serialize recording clocks, arbitrary Editor media sessions or callbacks. Cosmetic editing is not a native application-state snapshot. |
| Target acceptance        | [model.ts](../../../src/targets/model.ts) creates proposed snapshots and removes approval when opening one for editing. Baseline/source identity remain explicit in the document.                                                                                                                                              | Local approval never advances Current, the accepted native source, or visual qualification.                                                             |

Source inspection establishes these separations; concrete browser assertions and exported-file evidence belong in the integrated qualification and [export report](exports.md). No full configuration Cartesian product or native pixel parity is claimed.
