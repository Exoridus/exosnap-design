# Native source mapping and browser differences

This audit compares the React implementation with the supplied ExoSnap 0.11.0 source snapshot at **`69a17774178de752f59305330ba05a3a8ec08a8a`**. Source correspondence means that the documented QML file is a real, hash-verified native authority. It does not establish that the React implementation has every property, every captured state, or matching pixels.

The complete, searchable mapping is [component-coverage.json](../references/component-coverage.json). Each of its 145 rows preserves the native path and SHA-256, names the current React implementation when present, identifies a relevant story, and explains the remaining scope. [source-inventory.json](../references/source-inventory.json) retains the broader native property, dependency, geometry and accessibility inventory. [source-manifest.json](../references/source-manifest.json) pins all 173 supplied source files.

Use [the QML handoff workflow](qml-handoff.md) to turn an approved experiment into a native implementation task with explicit scope, layout ownership, input behavior and equivalent capture conditions.

## What the current map claims

| Native role       | Principal behavior implemented | Shared composition | Partial counterpart | No counterpart claimed |   Total |
| ----------------- | -----------------------------: | -----------------: | ------------------: | ---------------------: | ------: |
| Shared control    |                             15 |                 10 |                  22 |                      0 |      47 |
| Surface component |                              0 |                  2 |                  58 |                     27 |      87 |
| Screen            |                              0 |                  0 |                  11 |                      0 |      11 |
| **Total**         |                         **15** |             **12** |              **91** |                 **27** | **145** |

An implemented control has a reusable counterpart for its principal semantic behavior. A composition combines existing shared controls to represent the native item. Partial means a material drawing rule, behavior or model is missing. No counterpart claimed means generic resemblance has not been treated as implementation coverage. The 47 native control rows have varying scopes; the dedicated `ExoLedgerCard` now represents its principal reusable contract, and **all 145 rows remain visually unqualified**.

The 614 prepared reference compositions form 219 scenario families. Those records describe evidence and configuration, not 614 implemented or accepted browser screens. Their `webFidelity` field remains `not-qualified`. The public set contains 14 individually reviewed, unchanged native screenshots; the remaining native image rows retain metadata and provenance without publishing their pixels. See [coverage.md](coverage.md) and [input-inventory.md](input-inventory.md).

## Inspector provenance corrections

The following inspector source strings were corrected after checking the pinned manifest. Display names may describe a browser composition; the source field must name a real native file.

| Browser area         | Removed source filename        | Verified native authority         |
| -------------------- | ------------------------------ | --------------------------------- |
| Recorder preview     | `RecordPreviewStage.qml`       | `RecordPage.qml`                  |
| Settings format      | `SettingsFormatCard.qml`       | `SettingsFormatSection.qml`       |
| Settings audio       | `SettingsAudioSourcesCard.qml` | `SettingsAudioSourcesSection.qml` |
| Settings output      | `SettingsOutputCard.qml`       | `SettingsOutputSection.qml`       |
| Settings appearance  | `SettingsAppearanceCard.qml`   | `SettingsAppearanceSection.qml`   |
| Settings quality     | `SettingsQualityCard.qml`      | `SettingsQualitySection.qml`      |
| Synthetic controller | `GamepadOverlay.qml`           | `GamepadOverlayControls.qml`      |
| Recording HUD        | `RecordingHud.qml`             | `OverlayRecording.qml`            |
| Countdown            | `CountdownOverlay.qml`         | `OverlayCountdown.qml`            |
| Notifications        | `NotificationCenter.qml`       | `NotificationHub.qml`             |
| Recovery             | `RecoveryDialog.qml`           | `RecoveryOverlay.qml`             |

These authorities are in `app/quick/ExoSnap/Quick/`. Setup and Updater use their own `apps/setup/quick/` and `apps/updater/quick/` sources. The reference verifier now rejects literal window provenance paths that are absent from the pinned manifest, including the Editor's shared source-path prefix. This prevents invented filenames from becoming apparently authoritative metadata.

## Concrete primitive corrections

The shared layer was corrected where the native contract could be adopted without changing application state ownership.

| Primitive    | Native contract used                                                                               | Current browser behavior                                                                                                                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button       | Normal 36 px, compact 30 px, primary 44 px; labelled nonquiet normal actions have an 88 px minimum | Default primary intent selects 44 px. An explicit `size` still wins, so dense toolbars retain deliberate compact sizing. Icon buttons retain their square width. Disabled text uses `textDim`; only chrome loses strength. |
| Switch       | 44 × 24 px track, 18 px thumb, 90 ms movement; neutral disabled on/off rendering                   | Dimensions and neutral disabled states are adopted. Motion uses a CSS easing approximation; the browser focus outline remains distinct from Qt's border.                                                                   |
| Search field | Compact 30 px field with a clear affordance                                                        | The custom clear button empties the controlled value and restores input focus. It is disabled with the field. Browser-native clear decoration is suppressed where supported.                                               |
| Progress bar | 6 px bar and 120 ms OutQuad value motion                                                           | Height and duration are adopted with a CSS cubic-bezier approximation. The React API uses percentages from 0 to 100; the QML normalized value is an adapter difference.                                                    |
| Meter scale  | Marks at −60, −40, −20, −6 and 0 dBFS, with `(db + 60) / 60` positions                             | Labels sit at 0%, 33⅓%, 66⅔%, 90% and 100%; first/last labels remain inside the width. Three-pixel ticks, 9 px mono type and the inactive role are represented.                                                            |

Primary authorities: [ExoButton.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoButton.qml), [ExoSwitch.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoSwitch.qml), [ExoSearchField.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoSearchField.qml), [ExoProgressBar.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoProgressBar.qml), [ExoLevelMeterScale.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoLevelMeterScale.qml).

These corrections improve source alignment. They are not a pixel acceptance result: button leading glyph size, trailing-glyph support, state blending, native focus drawing and browser text metrics still differ.

## Editing, focus and browser-native controls

The largest behavioral difference in a shared field is ownership of an in-progress edit. [ExoTextField.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoTextField.qml) keeps a focused draft, suppresses conflicting external canonical updates while editing and commits through editing completion. The reusable React `TextField` updates its controlled value on each input event. It intentionally retains that existing contract so settings and inspector editing do not suddenly lose typed changes. A future native-compatible draft adapter should be designed with each caller's commit/cancel model. The Editor time field has its own temporary draft, but that does not make the general field a port of the native draft contract.

`NumberField` now separates the focused text draft from the canonical numeric value. Enter/blur commit a valid draft once, Escape cancels, external updates do not erase a focused draft, and invalid input returns to the latest canonical value. A 36 px field, 30 px stacked stepper column, native 14 px text, error/suffix roles and bounded fractional changes are represented. Qt locale parsing/formatting, decimals validation, reset menu, step-repeat and exact hover/tooltip timing remain incomplete. See [number-field.md](number-field.md).

`Checkbox` retains a real input and full-label target while drawing an 18 px native indicator in a 24 px minimum row. Its principal reusable contract is implemented; mixed state is an explicit web extension. `Slider` uses a 30 px input, 6 px inherited Basic-style padding, 4 px track and 16 px thumb. Both expose inspectable presentation states using the same CSS rules as actual interaction, with disabled precedence. Slider remains partial because continuous native `stepSize=0` and pressed/release/Escape gesture commit/cancel semantics are absent from its immediate `onChange` API. Font metrics, browser-owned range mechanics and rasterization remain different; both rows remain visually unqualified.

`Select` still uses a browser select. Native option detail rows, error/marked states, missing-value presentation, preferred 360 px popup width and 280 px popup-height limit are not represented. Authorities: [ExoNumberField.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoNumberField.qml), [ExoSelect.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoSelect.qml), [ExoCheckBox.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoCheckBox.qml), [ExoSlider.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoSlider.qml).

The browser dialog traps focus across enabled links, textareas and form controls, restores the invoker on exit and handles Escape. Confirmation now starts on Cancel, matching the native default-cancel intent. The 520 px browser composition still differs from the native 420 px width and footer placement. Menus render through a themed portal, escape clipped Editor panels, follow scaled trigger geometry and support tested arrow/Home/End navigation, Escape, Tab dismissal and return focus. Native submenu, type-ahead, tooltip delays and exact popup placement remain unqualified. See [ExoConfirmDialog.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoConfirmDialog.qml).

## Density and composition

Canonical tokens preserve the source palettes, Hanken Grotesk and IBM Plex Mono, both appearances, four accents, fixed-dark overlay roles, 40 px titlebar and 30/36/44 px control families. The native application's minimum is 860 × 700; its preferred 1280 × 720 size differs from the regular 1280 × 800 reference capture. Qt implicit text measurement, device-scale rasterization and CSS font fallback can still produce different line breaks and baseline positions. The imported fonts reduce that discrepancy but do not remove it.

Settings uses a constrained content column and changes to two columns around the native 1000 px content threshold, equivalent to roughly 1064 px window width after side margins. Shared `SettingRow` remains partial because native stacking, readout/warning slots and truncated-hint tooltip behavior are richer than its current flexible DOM layout. `Card` lacks the native landed attention pulse. The Recorder uses a compact preview and transport composition, but its preview radius and media drawing are not qualified against the native frame.

The Editor carries the most detailed browser state model: keyed clips, selection, split/trim/move, snapping, undo/redo, track controls, side panels and export fixtures. Its layout follows the native 40 px rails, nominal 300 px panels, minimum 240 px panels, viewer-space constraints and timeline split. Each Edit QML item remains partial because native media services, all captured scenarios, temporal precision and exact drawing are not fully ported. Authorities: [SettingsPage.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/SettingsPage.qml), [ExoSettingRow.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoSettingRow.qml), [EditPage.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/EditPage.qml), [RecordPage.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/RecordPage.qml).

Ordinary timeline clip colors now follow the native `EditTimeline.qml` derivation. A low-saturation track tint is composited over the current raised surface for the body and ordinary/selected headers. Names and waveforms use the matching text roles in both themes; selected top lines and ordinary borders retain their separate meanings. Accent-token and instance overrides remain live. Missing-media hatching, synthetic preview imagery, waveform generation and unmodeled donor/hover states remain approximations. The [palette evidence](evidence/editor-palette-2026-11-29.md) records the failing old-color check, corrected browser result and candidate provenance.

## Reusable patterns and remaining window gaps

Seven `Patterns/Native compositions` stories expose settings sections, audio track lists, diagnostics stages/issues, last-session events, reference disclosures, auxiliary progress and navigation/overflow. They use reusable `IssueCard`, `LastSessionCard`, `ReferenceRow`, `PipelineStepCard`, `SetupHeader`, `SetupProgress`, `SessionTimeline`, `NavTab`, `LinkButton`, `FieldErrorMark` and `ScrollBar` exports. These examples demonstrate local actions and stable item identities. A wrapper does not silently convert the corresponding native component into a complete port. In particular, the explicit scrollbar has a fixed 20% thumb instead of the source content-ratio thumb.

| Window family      | Useful local behavior                                                                          | Material native gap                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Recorder           | Source fixtures, start/countdown/pause/stop/review, retry and device controls                  | Asynchronous source discovery, capture encoding, source lifetime and the complete native failure matrix |
| Editor             | Local document operations, selected-clip properties, playback clock and export progression     | Real decoding/mixing/encoding, filesystem projects and all native fixture states                        |
| Settings           | Controlled values, expert visibility, theme/locale and audio fixtures                          | Persistence, capabilities, native preset/file dialogs and global hotkey capture                         |
| Diagnostics / Logs | Healthy/degraded fixtures, details, searchable/filterable/copyable synthetic logs              | Live probes, device-capability matrix, full native telemetry and process logs                           |
| Setup / Updater    | Compact decision/progress/failure/completion fixtures                                          | Installer/download/signature/apply/rollback work and every captured branch                              |
| Desktop overlays   | Countdown, HUD actions, interactive region draw/move/resize and notification/recovery fixtures | Native desktop capture and window ownership, full queue/lifetime services and real recovery work        |
| Controller overlay | Labelled generic controller illustration and local interaction                                 | Original controller asset families and hardware input                                                   |

The Setup simulator currently uses a generic browser fixture destination rather than the native Windows destination. The compact Updater pattern preserves the original reference fixture version labels `0.9.0-rc4 → 0.9.0-rc5`; this does not change the pinned application baseline. The About simulator presents 0.11.0 while its native evidence includes `0.11.0-dev`. These are recorded fixture differences, not evidence that the archive baseline has changed.

Runtime `Brand` now renders the original, hash-verified mark and outlined wordmark SVGs. `src/tokens/brand.json` preserves the source-backed optical specification. The browser applies the native Small (≤20 physical pixels), Medium (≤48) and Large profiles to circle strokes and the outer-ring opacity, while leaving status glyph strokes and dash patterns unchanged. Inline wordmark height follows the native `typeSize × 23.418 / 26` rule and retains its 93.2:23.418 aspect ratio. Theme and accent roles recolor the original markup through CSS variables; no user-supplied SVG is evaluated.

Recording uses six original frames and processing four at the native 250 ms cadence. The live shell switches the mark for recording, pause, recovery and failure; Foundations exposes all states, manual frames and density comparisons. Reduced-motion preference disables automatic animation. The native bounded Saved-state dwell and standalone mark content margins are not reproduced by the shell. Physical-size profile selection is represented, but Qt/Cairo/browser SVG rasterization and cross-monitor density behavior remain visually unqualified. Primary authorities: [BrandMarkSvg.cpp](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/ui/brand/BrandMarkSvg.cpp), [BrandMark.h](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/ui/brand/BrandMark.h), [RecordingPulse.h](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/models/RecordingPulse.h) and [ShellPresenceAdapter.cpp](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ShellPresenceAdapter.cpp).

Waveforms, test cards, Editor preview scenes and audio levels are synthetic. Original controller artwork and ambiguous media were excluded for provenance reasons. See [source-notices.md](source-notices.md).

## Acceptance boundary

`npm run verify:references` checks source hashes, paths, inventory counts, assets, PNG metadata and provenance. TypeScript/lint checks establish build consistency. Browser workflow checks establish only the interactions they execute. A qualitative overlay/difference view helps review dimensions and drawing, but does not produce a numerical pixel score or mark any reference qualified.

Native visual acceptance still needs a matching source scenario, appearance, accent, locale, logical size, device scale and font environment, followed by an explicit review of the actual React render against the unchanged native capture. A successful build or a source-linked inspector selection cannot substitute for that review.

## Bounded accessibility and preview checkpoint

The shared-control behavior suite covers 14 focused cases; the integrated Firefox Editor workflow also exercised the narrow 860 px track menu with real pointer input. This improves the browser interaction contract without claiming the full Qt accessibility or rendering contract. See [accessibility-audit.md](accessibility-audit.md) for the measured six-case axe scan and outstanding manual review.

`PreviewTestCard` follows [PreviewTestCard.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/PreviewTestCard.qml): seven 0xC0 bars, eight gray steps, a 16 × 9 grid at 18% alpha and the literal `TEST CARD 1920x1080` label. CSS proportional geometry targets the Recorder's 16:9 frame; arbitrary-aspect layouts and Canvas pixel rounding are not qualified. Synthetic Editor thumbnails omit the incidental SCORE annotation while the full preview retains it, so decorative text does not conflict with clip action names.

The two explicit crossfade presets provide linked 0.8-second junctions, bounded timing/curve/audio-law changes, hard-cut conversion, overlap removal and undo/redo. `edit-crossfade-popup` opens the modal; `edit-transition-selected` opens Details. The selected-junction Details panel remains full stage height, unlike the native compact layout. Both remain partial simulations with no visual-equivalence acceptance.

## Titlebar navigation and measured compact branding

The titlebar follows the width-budget rule in [AppShell.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/AppShell.qml): measure the complete brand, destination labels, source-confidence readouts, status, notification bell, window controls and spacing before deciding whether to hide the wordmark. The browser keeps the original Brand's intrinsic width invariant while clipping its allocated viewport, which avoids a compact/expanded observer feedback cycle. At its current native-sized artwork geometry, compact mode retains the 18 px mark and frees the 56 px wordmark, 8 px gap and 24 px end space. Locale, recording state and available width participate in the measured decision.

[ExoNavTab.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoNavTab.qml) measures both normal and selected label weights. The shared browser `NavTab` does the same through hidden, accessibility-excluded measurement spans, keeping each destination's width stable when selection moves. Shared `Tabs` moves focus with Left/Right and activates with Space/Enter; it reveals focused or selected destinations inside its scroll strip. The existing navigation pattern includes a deliberately constrained 180 px shared-Tabs fixture so overflow can be tested without inventing overflow in the repaired shell.

[WindowChromeButton.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/WindowChromeButton.qml) provides the 46 × 40 px cell, direct `textSecondary` glyph color, `error`/`errorInk` Close hover roles and 7 px minimize line. Those rules are adopted. Paused status resolves the native derived appearance role in both themes.

The two navigation browser workflows passed: full branding at 1280 px; compact German recording layouts at 860 and 1000 px with exactly 88 px released, all destinations visible and window controls within bounds; stable selection widths; keyboard focus/activation; both paused colors; and real overflow reveal in the isolated fixture. The [candidate evidence and manifest](evidence/native-navigation-2026-11-29.md) pin the tested source, bundle and reviewed light minimum-size capture. Qt/browser text metrics, native edge fades and wheel routing, desktop hit testing/Snap Layouts and exact restore-glyph drawing remain outside this qualification. These checks do not change the visual-acceptance status of any native mapping row.

## Source-confidence readout

`src/components/SourceConfidence.tsx` corresponds to the pinned [SourceConfidence.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/SourceConfidence.qml). The header now derives this readout from the same inclusion state as the Recorder transport. Source-selection actions stay in that transport; the header cells expose descriptive text and hover titles without click handlers or extra Tab stops. This follows the native [AppShell.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/AppShell.qml) distinction between a permanent confidence readout and interactive window controls.

| Native rule                                                          | Browser representation                                                                                            |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 20 × 24 px cells, 18 px glyphs, 8 px gap                             | Fixed cell geometry and the original speaker, microphone and webcam SVG masks                                     |
| Error, then warning, then inclusion-dependent success/dim text roles | `errorText`, `warningText`, `successText` and `textDim` variables, including the distinct light-theme text colors |
| Exclusion is a separate 20 × 1 px rectangle rotated −45°             | A centered dim slash remains present even when an excluded cell has an error or warning tone                      |
| Static text named from the model description, with a hover tooltip   | Accessible text and a browser `title`; glyphs and the slash are decorative                                        |

The reusable prop is a typed `indicators` array with a source key, inclusion flag, optional normal/warning/error tone and full description. `components-source-confidence--indicators` exposes a single row through individual Controls and compares included, excluded and warning/error groups. `components-source-confidence--recorder-binding` exposes the existing Recorder inclusion booleans and its global audio-failure flag.

The mock cannot identify a failed audio device. Its adapter applies a warning only to included audio cells and explicitly says that the affected input is unspecified. It does not label a particular device unavailable, change excluded sources or infer webcam health from an audio/encoder/output failure. These are fixture descriptions, not native engine telemetry.

Seven unit behavior cases cover static accessibility and Tab exclusion, controlled transport updates, independent tone/slash behavior, uncertain audio-failure mapping, unrelated failure types and localized/fallback descriptions. Native tooltip timing and appearance, Qt SVG/device-scale rasterization, real per-device confidence and pixel equivalence remain unqualified.

The two canonical Firefox workflows passed against the integrated production build. They measured the declared geometry and semantic CSS colors in both appearances, exercised excluded-error precedence through story args, and verified real transport-driven state updates plus the German degraded-audio description. The [evidence manifest and captures](evidence/source-confidence-2026-11-29.md) identify that working-tree candidate; this is a bounded component check, not native visual acceptance.
