# Studio qualification — 2026-12-01

This work qualifies the existing ExoSnap Design workspace on an isolated Draft-PR branch. It preserves the simplified contextual header and does not change `main`, its published site, or the accepted native baseline. The maintainer reviews the candidate before integration.

## Immutable starting references

| Reference                                     | Revision                                   |
| --------------------------------------------- | ------------------------------------------ |
| Initial design `main`                         | `7249023849b053b51e8525f30b520d1ffcd8bfd0` |
| Recovery/evidence checkpoint on review branch | `584e9ab18547a7de34c9dadcca34eef145017b57` |
| Accepted released native source, read only    | `cee33654a26bb10e3ad020e62f75e2c4756d337b` |
| Historical native screenshots                 | `69a17774178de752f59305330ba05a3a8ec08a8a` |
| Review branch                                 | `work/studio-qualification-20261201`       |

The final candidate is the Draft PR head. Its CI artifact includes `build-info.json`; GitHub's PR workflow records the checked merge revision separately from the branch head. The [baseline results](baseline-checks.json) record 360 passing unit tests and the existing formatting defect in the toolbar test helper. The original workspace and its recovery material were retained. No dependency or lockfile upgrade was made.

## Working changes

- Current remains interactive and has no design overrides. The View menu links the exact native revision. Opening Current in Lab copies the reproduction context; returning to Current restores its independent baseline.
- Lab panels can collapse independently on a desktop. Below 1180 px, one panel is shown at a time; below 760 px it moves below the canvas. Experiment actions remain in the contextual menu when Layers is closed or Preview is active. Source metadata moves into a disclosure; the main product stays prominent.
- Menus support keyboard entry, arrow navigation, Escape and focus return. Import focuses its text field, keeps errors in the dialog and restores focus on cancellation. Editing intercepts product keyboard actions as well as clicks. Menu navigation cannot nudge the selected layer.
- The notification hub now respects the same application boundary as native popups: Studio controls preserve its open state and unread entries, while an outside click inside the product still dismisses it. Theme, locale, scale and export can inspect the open notification state.
- Move and resize gestures are single undo entries. Escape, pointer cancellation and lost capture restore the prior document and redo branch. Autosave waits for the gesture to finish. The separate application-window resize control also holds a local preview and commits one authored size; its keyboard controls remain available in Edit. Selection geometry observes containing layout and transform changes, including fit, panel collapse and zoom.
- Existing v1 records, stable IDs and storage keys remain. Interrupted or unsupported draft loading cannot overwrite saved bytes. Authored View changes remain blocked while a saved draft is loading; a delayed-load regression preserves the complete old document. Retry, original-file download and explicit replacement remain available. Full collections refuse a new save instead of deleting older work.
- Runtime navigation and simulation do not alter the authored document. Explicit Studio appearance/size controls are authored and undoable. A meaningful edit captures its current deterministic scene; arbitrary live media/session state is not serialized.
- Targets are independent, uniquely named snapshots. New, migrated and copied Targets are proposed; approval is explicit. Later Lab edits, visiting Targets, product navigation and same-name proposals do not alter an earlier approved snapshot. Current requires a separate native implementation and maintainer acceptance.
- PNG export preserves borders, offscreen element position, direct scrolled SVG/text, pinned sticky headers, fonts and glyphs. Seven normal, pinned, boundary-clamped and scaled sticky poses match all 180,720 compared RGBA pixels. JSON round trips preserve editable IDs, properties, source mappings and configured assets. TSX uses repository-native components and is semantically compiled and rendered. Native handoff describes source, status, reproduction settings, changes and separate companion files.
- Recorder overlay transactions, preset keyboard behavior and Logs empty/long scenarios now follow pinned native contracts. The narrow Logs category overlap is corrected in both tested locales/appearances.

## Acceptance journeys and evidence

| Required journey                                            | Actual qualification source                                                                                             |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Current navigation and product states remain independent    | Existing application/recorder/editor/settings/auxiliary browser suites; `authoring-workspaces.spec.ts`                  |
| Current → Lab label/spacing edits preserve Current          | `persistence-qualification.spec.ts`; existing authoring workspaces journey                                              |
| Canvas/tree/inspector stay synchronized                     | `inspector.spec.ts`; `studio-qualification.spec.ts`                                                                     |
| Scaled move/resize, cancellation and undo/redo              | 50% and 100% Studio cases; original 15-step inspector workflow; history cancellation unit cases                         |
| Preview/Edit retains edits without firing product actions   | Inspector browser journey; keyboard-boundary component tests                                                            |
| Reload restores an edited experiment                        | Exact portable-document equality in the persistence browser journey                                                     |
| Older valid saved document is preserved/migrated explicitly | Historical v1 import browser case and migration/persistence model tests                                                 |
| JSON export/import in an empty fresh context                | Persistence browser round trip; live Record/Pause handler exercised after restore                                       |
| Target snapshot survives further Lab changes                | Exact proposed/approved JSON comparisons, independent Lab return and same-name proposal browser case                    |
| Actual PNG contents and dimensions                          | Studio workflow downloads plus six isolated capture-engine browser cases; inspected [exported PNGs](exports/README.md)  |
| Actual generated React compiles and renders                 | Three semantically compiled TSX files; product and Workshop handler replay; [hash-linked evidence](exports/README.md)   |
| Recoverable failure provides useful feedback                | Unsupported-draft recovery byte comparison; malformed import dialog; original unsafe-style/invalid-prop rejection cases |

[Verification results](verification.json) record the completed command outcomes and exact counts. Source tests are retained in the repository. Screenshot evidence proves the shown browser state; it does not alone prove interaction or native pixel equivalence. Successful browser assertions and exact document/byte comparisons provide the corresponding behavior evidence.

Final local checks pass TypeScript, ESLint, formatting, 408 unit tests in 53 files, 7,255 reference integrity checks and both production builds. The complete 106-case browser run passed 104 cases and exposed a Recorder execution stall and the notification-boundary defect. After correction, the 20 affected application/notification/Studio cases passed 19 cases; a renderer crash interrupted the remaining notification case, which then passed unchanged in a fresh browser. All 106 cases therefore have passing evidence across the recorded runs. The final clean full-candidate CI outcome is recorded on the Draft PR; this report does not relabel an interrupted or failed local run as wholly successful.

The [first PR CI run](https://github.com/Exoridus/exosnap-design/actions/runs/46605593147) also passed the checks, all 408 unit tests, reference verification and both builds, then passed 105 of 106 browser cases. Its original-font comparison exposed a reference-rasterization difference in Chromium 159: the exported PNG was byte-identical to the local export, while the CI browser screenshot alone used colored LCD subpixel edges. The font fixture now disables LCD text only for that comparison, matching the grayscale coverage used by Canvas PNGs. Production capture code and the 0.08 mismatch threshold remain unchanged; comparison metrics are attached before assertions so a failed run retains them. The Draft PR records the subsequent complete CI result against its exact head.

The extended Studio cases compare complete documents and rendered bounds through committed movement and undo/redo at both 50% and 100%. A separate final narrow check verifies that the complete product fits at 390 px and the Record button remains visible. Screenshot capture waits for the application and its footprint to agree, avoiding a transient frame before the ResizeObserver applies fit scaling.

## Before and after

These comparison captures use the same route, scenario, dark theme, aqua accent, German locale, logical 1280 × 800 window, fit scale, device scale 1 and reset scroll position. Selection is RecordButton in editing captures. The Editor view uses `edit/edit-media`. Host dimensions are in the filenames and capture manifests. The after capture additionally checks a laptop and narrow review layout. An initial interim after screenshot exposed stale selection geometry; only the corrected final capture is retained here.

| View                       | Before                             | After                             |
| -------------------------- | ---------------------------------- | --------------------------------- |
| Current, 1440 × 1000       | [Current](before/current-1440.png) | [Current](after/current-1440.png) |
| Lab editing, 1440 × 1000   | [Lab](before/lab-1440.png)         | [Lab](after/lab-1440.png)         |
| Editor/media, 1440 × 1000  | [Editor](before/editor-1440.png)   | [Editor](after/editor-1440.png)   |
| Constrained Lab, 980 × 800 | [Lab 980](before/lab-980.png)      | [Lab 980](after/lab-980.png)      |

The constrained canvas grows from 570 px to 692 px while the inspector is open; closing that panel exposes the full review width. [Logs evidence](native-coverage.md) separately fixes identical EN/dark and DE/light logical 860 × 700 overflow cases. [Export evidence](exports/README.md) includes actual PNG and TSX files, original-font/glyph comparison and semantic/replay hashes.

The 1440 px Current comparison has **zero differing RGB pixels**. Additional captures show [1366 × 768 Current](after/current-1366.png), [390 × 844 Current](after/current-390.png), [collapsed panels at 980 px](after/lab-980-collapsed.png), [the authored Lab example](after/lab-authored-1440.png) and [its proposed Target](after/target-proposed-1440.png). At 390 px, the entire logical 1280 × 800 application fits into 358 × 223.75 px; this supports desktop-product review rather than a separate mobile product layout.

The proposed **Recorder Start** example changes the button label to “Aufnahme starten” and its component padding to `12px 20px`. Its actual [JSON](exports/Recorder-Start.json), [TSX](exports/Recorder-Start.tsx), [PNG](exports/Recorder-Start-application.png) and [native handoff](exports/Recorder-Start-handoff.md) were downloaded through the Studio Export menu. It is an example proposal, not a maintainer-approved native change.

## Review build and remaining boundaries

The existing PR workflow produces the `exosnap-design-review` artifact. Follow [preview instructions](../../preview-review.md), open `studio/`, and check the same source identity in `build-info.json`. This artifact is reviewable without npm installation. The existing main-only deployment condition is unchanged.

Native Windows/Qt execution and fresh accepted native captures were unavailable. All 145 components and 614 reference compositions remain visually unqualified; all 11 screens are partial. There are 215 local presets, 176 mapped native families and 43 reference-only families. See [native coverage](native-coverage.md) for precise source reconciliation and remaining audio-routing, view-local scene, streaming Logs and transient-state gaps.

PNG exports the current rendered viewport, including live product interaction and scrolling; reopen the saved Target for its canonical scenario before exporting. JSON/TSX preserve the saved deterministic composition rather than arbitrary media projects or recording clocks. Custom TSX compositions need their original story children. Reparenting is intentionally limited to added Lab components and compatible containers. Browser storage is local to its origin; JSON transfers work between the published site and a review origin. No repository write backend or React-to-QML conversion is implied.

Maintainer acceptance should review workspace usability, representative native comparisons and each proposed Target's intended native change. Marking a Target approved does not publish this PR or advance Current.
