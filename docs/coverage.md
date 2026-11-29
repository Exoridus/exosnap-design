# Source and reference coverage

This document records the catalog/reference, shared-control and current window-simulation checkpoint. It distinguishes source coverage, implemented behavior and visual acceptance. The native authority is ExoSnap 0.11.0, `69a17774178de752f59305330ba05a3a8ec08a8a`.

## Reference data

| Evidence layer                   | Current coverage | Meaning                                                             |
| -------------------------------- | ---------------: | ------------------------------------------------------------------- |
| Native QML inventory             | 145 source items | Every catalogued native component has a path, hash and source link. |
| Historical generated registry    |    1,113 entries | Aliases, states and sets; not independent React controls.           |
| Prepared reference compositions  |              614 | Configuration records with source paths and definition hashes.      |
| `(area, scenario)` families      |              219 | Appearance, accent, locale and viewport are grouped under a family. |
| Registered application scenarios |              171 | Source capture scenarios; 161 have native capture evidence.         |
| Native image metadata            |    1,496 records | Every PNG matched the supplied archive hash and decoded.            |
| Public native images             |               14 | Individually reviewed, unchanged originals; about 1 MB total.       |
| Imported visual assets           |               82 | Six fonts, 59 glyphs and 17 brand SVGs, with license provenance.    |

All 614 composition rows remain `webFidelity: not-qualified`. A reference composition is neither a completed React implementation nor a passing visual comparison. Ten registered Settings full-page scenarios have no successful native capture; source-only evidence remains labeled accordingly.

## Foundations and shared controls

The Foundations section contains Welcome, Colors, Typography, Spacing and shape, Motion, Icons, Brand and assets, and Component source map. It shows both appearances and all four accents, keeps fixed-dark roles visible, documents the native 860 × 700 minimum window and distinguishes the preferred 1280 × 720 window from the regular 1280 × 800 reference capture.

The Components section retains seven overview stories: Buttons, Fields, Selection, Feedback, Overlays, Media and Patterns. Examples use the shared React exports. They exercise controlled fields, bounded numbers, toggles, sliders, segmented choice, progress, notices, menus, dialogs, disclosure, tables, media fixtures and pipeline state. Forced button states are inspectable alongside actual pointer and keyboard interaction. Source footnotes identify the related QML files.

Seventeen additional typed playgrounds expose actual Storybook Controls while preserving every overview ID and default:

| Family       | Playgrounds | Configurable examples                                                          |
| ------------ | ----------- | ------------------------------------------------------------------------------ |
| Fields       | 4           | Text value/error/type, search and clear, numeric bounds/step, selected format  |
| Selection    | 4           | Switch, checkbox/mixed state, slider bounds and exclusive segments             |
| Feedback     | 4           | Badge, status pill, dismissible notice and progress                            |
| Compositions | 3           | Card text/action slot, confirmation open/destructive state and menu item flags |
| Media        | 2           | Synthetic audio level/waveform and test-card/scene composition                 |

Each story is typed against the shared export's props, or explicitly names a serializable adapter for content and item callbacks. Controlled stories use Storybook's [useArgs API](https://storybook.js.org/docs/writing-stories/args) so Controls and canvas interactions share values; event args use official [fn spies](https://storybook.js.org/docs/essentials/actions). Their Controls are available in the addon panel; use Show addon panel when it is collapsed. Fixed state comparisons are labeled and inert, leaving the live component as the interaction target. Global theme/accent/locale continue to apply. These stories expose existing behavior and do not increase the native implementation or visual-qualification counts.

[component-coverage.json](../references/component-coverage.json) maps all 145 native items after auditing the shared controls, pattern stories and current windows: **15 implemented, 12 composed, 91 partial and 27 not implemented**. Among the 47 native controls, 15 have their principal semantic behavior implemented, 10 are shared compositions and 22 are partial. `ExoLedgerCard` now has a dedicated reusable counterpart, and the corrected Checkbox represents its principal source-backed contract. All 11 screens are partial simulations. Every row remains visually unqualified and records a concrete scope note plus a relevant story when available. See [native-mapping.md](native-mapping.md) for the property-level differences, corrected source paths and the adopted native dimensions.

An `implemented` entry has an explicit reusable counterpart implementing the principal semantic control behavior. A `composed` entry is represented by a reusable assembly of shared controls or inline composition, without claiming the full native component contract. A `partial` entry has a material native drawing rule, behavior or property still absent. A `notimplemented` entry is catalogued without claiming a complete dedicated counterpart.

Seven additional Patterns stories cover settings sections, keyed audio tracks, diagnostic stages/issues, session summaries/events, expandable reference checks, auxiliary progress, and navigation/help/overflow. They reuse eleven source-linked wrappers, including an explicit keyboard/pointer scrollbar, while preserving the distinction between a composition and the complete native contract.

Two source-confidence stories add individual indicator Controls and the Recorder binding. The shared readout uses original glyphs and native cell/tone/exclusion rules, exposes static descriptions and leaves source changes in the transport. Seven unit cases and two Firefox browser workflows passed, including both appearances, excluded-error precedence, live inclusion updates and localized uncertainty about the mock audio failure. Its mapping is partial: browser tooltips, real per-device telemetry and native visual equivalence remain unqualified. See the [source-confidence evidence](evidence/source-confidence-2026-11-29.md).

Original controller art is excluded pending asset-specific attribution. The Brand story's small generic controller is a newly code-drawn teaching fixture and is labeled as a replacement. Synthetic waveform and Editor preview illustrations are similarly distinct from native screenshot evidence.

## Reference browser and comparison

The reference browser searches capture paths, page/state labels and hashes. It filters by suite and public availability, with bounded pagination. Metadata-only entries disclose why an image is absent and allow a local PNG, JPEG or WebP to be opened without uploading it.

The scenario browser groups the 614 rows into 219 families. [scenario-support.json](../references/scenario-support.json) explicitly maps every family: **53 have a local preset and 166 are reference-only**. The ledger contains 53 supported local initialization presets; 44 are linked by a native family. These are counts of partial prototypes and routing relationships, not native-equivalent states. Each row exposes source links, configuration counts, native capture availability, the exact target preset and its limitations.

The `edit-crossfade-popup` and `edit-transition-selected` families now route to their own checked presets. Their linked 0.8-second junctions support bounded timing, curve and audio-law edits, hard-cut conversion, overlap removal and undo/redo. Browser workflow checks passed, but native compact Details height and visual equivalence remain unqualified.

The empty and drawn region families now initialize distinct interactive presets. Pointer drawing, movement, all four resize handles, bounds and physical-pixel minimum, keyboard adjustment, aspect presets and Apply/Cancel are checked in two browser workflows. A separate locked preset is supported from QML evidence only; it adds no invented native capture or composition family. The desktop backdrop is synthetic. See the [region evidence record](evidence/region-selection-2026-11-29.md).

The `edit-source-relink-review` family now initializes its own 620-pixel review with two short Commentary audio clips. Browser checks cover identity/duration/overlap gates, Apply, undo/redo and missing-media recovery. Its initial adoption/audio choices differ from the native capture, and its sample selector and Combined mix are explicitly synthetic. The sibling `edit-source-audio-choice` remains reference-only; media I/O and audio routing are not implemented. See the [relink evidence record](evidence/editor-source-relink-2026-11-29.md).

The two native notification-hub families now open distinct empty and seven-entry shell presets. Their reusable bell/history model supports keyed replacement, explicit read/dismiss actions, source urgency, retained history and local action routing. Source-confidence indicators follow the Recorder simulation without adding toggle behavior. Four notification component stories and two source-confidence stories expose their data contracts; a 120-entry history is a synthetic stress example, not an invented native family. See [notifications.md](notifications.md) and the [notification browser evidence](evidence/notification-hub-2026-11-29.md).

The two Diagnostics ledger presets are explicit synthetic current/stopped sessions. They use the reusable LedgerCard and preserve evidence while changing expansion, active state and ordering. Occurrence actions seek the existing Editor, Show in log filters fixture entries, and the assisted action opens Audio settings without silently settling a warning. Their availability does not promote the native after-stop, issues or in-depth families to supported status.

Known aliases are normalized deliberately: native `edit-export-done` opens `edit-export-complete`, and capitalized Settings `Expert` opens `settings-expert`. Logs, Setup, Updater and overlays use their own actual stories. A reference-only family offers a clearly labelled related baseline; its unsupported native state name is never forwarded to a reducer that would silently fall back to ready. An unknown area has no launch link. The support filter separates local presets from reference-only records.

`ReferenceCompare` accepts the real React composition as `children` and a reviewed reference ID, capture path or composition key. It supports side-by-side, opacity overlay and CSS `mix-blend-mode: difference` views. It labels dimensional mismatches, offers a browser-local image, and preserves native-image provenance. Image URLs are revoked when replaced or removed. No image is uploaded or added to public evidence by this browser action.

Visual difference is qualitative. It is not a numeric pixel metric, tolerance threshold, rendered image export or automatic acceptance result. Matching source dimensions and typography is necessary before drawing conclusions from the view.

## Verification

Run `npm run verify:references` to check asset hashes and sizes, PNG signatures/dimensions/hashes, safe repository paths, baseline consistency, source-map completeness, composition identities, scenario references and license notices. The verifier also checks literal window QML provenance, coverage source hashes, coverage totals and the complete scenario support ledger. The original 3,799-assertion inventory run was expanded as these checks were added; use the current command output for the latest assertion count. It does not requalify native files omitted from the public repository or inspect every possible secret format.

TypeScript compilation passed after the catalog/reference stories and reusable pattern wrappers were added. The scoped lint and integrity checks are rerun for the final combined checkpoint. Browser workflow, responsive behavior and visual qualification belong to the actual implementation acceptance run. This document does not claim a browser or pixel-equivalence pass from compilation.

The typed-playground checkpoint was checked against the production Storybook build in Firefox: all 17 new stories mounted without page errors, the three existing component keyboard workflows passed, and the new Controls workflow verified manager-to-canvas value/disabled/error updates plus canvas-to-manager value updates. The light synthetic-preview URL args were also checked. The built index contained 95 story entries and 9 docs entries; this is an index count, not a claim that every story was behavior-tested. The two new routing regressions cover the exact relink/region targets and preserve the unsupported audio-choice sibling and absence of a native locked-region family. Scoped routing tests passed 10/10, and reference verification passed 5,831 checks after the metadata update.

The subsequent shell/status checkpoint builds 103 stories and 11 docs entries. It qualifies the two native notification routes with an additional routing regression (11/11), and reference verification passes 5,849 checks. Focused browser checks cover source-confidence geometry/colors and Recorder binding, notification read/actions/long-history behavior, native compact branding and constrained navigation, the corrected timeline palette, and the complete Inspector round trip. Candidate evidence has explicit source/build hashes; public release results are tracked separately in [CONTINUATION.md](../CONTINUATION.md).

The following controls/ledger checkpoint builds **108 stories and 12 docs entries**, passes **203 unit/component cases across 27 files** and **5,868 reference checks**, and adds the two explicitly synthetic ledger presets. Five selection and two ledger Firefox workflows passed. After independent review corrected numeric-draft ownership during timeline selection, the final Editor/NumberField run passed all **15 canonical cases**: the nine existing Editor workflows, three field workflows, two ownership/gesture cases and one real height override. Separate evidence manifests retain the tested build identities and earlier failures; native pixel qualification remains unchanged.

The final synchronization checkpoint `e90c8dc08d8013588d490a106f48ce77749892b1` additionally passed **55/55 Chromium cases without retry on the CI fixture and 55/55 against the actual public origin**, after exact clean revision verification. See [the public verification manifest](evidence/public-release-e90c8dc.json). It strengthens four Home/End assertions without changing runtime code; the earlier public run's one retry remains recorded separately. Browser behavior qualification does not promote native component completeness or pixel-fidelity flags.

The bounded component accessibility checkpoint adds 14 behavior tests for portal placement, menu keys and dismissal, dialog tab containment and return focus, Cancel-first confirmation, segmented keys, search clear/refocus, disabled behavior and locale/theme propagation. The latest six-case axe scan and its remaining manual-review items are recorded in [accessibility-audit.md](accessibility-audit.md). These checks do not establish complete WCAG conformance or native pixel parity.

See [input-inventory.md](input-inventory.md) for full archive integrity, sensitivity and exclusion findings, and [source-notices.md](source-notices.md) for licensing provenance.
