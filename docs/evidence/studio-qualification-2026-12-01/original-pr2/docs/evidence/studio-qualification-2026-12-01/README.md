# Studio qualification — 2026-12-01

This candidate makes the existing ExoSnap Design workspace safer to use for a small design experiment and a reproducible native handoff. It preserves the compact contextual header, shared React/TypeScript product compositions, version-1 documents, existing storage keys and accepted native identity. It does not merge or deploy the default site.

## Immutable references and scope

| Reference                              | Identity                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------ |
| Design starting point / unchanged main | `7249023849b053b51e8525f30b520d1ffcd8bfd0`                                           |
| First implementation checkpoint        | `0c98ef63fc7cb9d5b8409c12712c0ad345a19bc1`                                           |
| Eight reviewed behavior fixes          | `e3fa612f460c56b4ea134eba05d6e790b2d29014`                                           |
| Final runtime / capture source         | `232c62d474c188d496a20482769da6ffc1b7536f`                                           |
| Final runtime tree                     | `41a371b3923540d3f8514b1e70eebf26d7034e8a`                                           |
| Review branch                          | `work/studio-workflow-qualification`                                                 |
| Draft review                           | [PR #2](https://github.com/Exoridus/exosnap-design/pull/2), targeting unchanged main |
| Accepted native release                | ExoSnap v0.11.0 — `cee33654a26bb10e3ad020e62f75e2c4756d337b`                         |
| Historical native image evidence       | `69a17774178de752f59305330ba05a3a8ec08a8a`                                           |

Initial inspection covered repository instructions, current remote heads, open PRs, prior reports, existing worktrees, storage, dependencies and authentication. The initial main had no open PR to extend. Work continued in an isolated branch; a detached starting-point worktree supplied the before images. Native source was read at the exact accepted Git object, independently of moving branches. Only this design repository was changed.

Storage was constrained on the shared execution volume. The isolated worktree and retained evidence use a separate available volume; dependencies and reviewed assets were reused. Existing experiments, recovery files, unrelated worktrees and other agents' changes were preserved. Publishing uses authenticated Git operations on the review branch only. The PR workflow archives the actual head build, while its deployment jobs remain restricted to main.

## Preserved capabilities and implemented improvements

The starting point already had working product simulations, scenario presets, Preview/Edit, hierarchy/inspector selection, property editing, dragging/resizing, history, local persistence, JSON portability and preliminary PNG/TSX support. The later one-header cleanup was retained: Current emphasizes the product, View and Export remain menus, and editing controls appear contextually.

This qualification addresses concrete failures and gaps:

- **Workspace ownership:** Current never applies Lab overrides. Plain Lab navigation resumes its own draft and history. Explicitly opening a Target preserves different prior Lab work before loading an editable proposed copy. A first local draft survives a failed or deferred primary save.
- **Preservation:** completed edits flush on workspace/story/page boundaries and have a synchronous recovery journal. Old write completions cannot erase newer recovery. Failed reads protect original bytes; export and named copies provide recovery paths. Named collections update atomically, retain unreadable entries and reject capacity limits without eviction. Automatic preservation performs name allocation/reuse inside the transaction and keeps offscreen source mappings, so stale menus or another tab cannot overwrite different saved content.
- **Editing:** collapsible panels, roving tree focus and predictable canvas keyboard actions. At browser widths of 761–1100 px, the active editing panel docks beside the canvas; at 760 px and below, one panel overlays the review view. Preview and Edit preserve the design and selection while routing product actions deliberately. Gestures have a single history entry and cancel on Escape, capture loss or mode changes; history navigation cancels an unfinished gesture first.
- **Quiet controls:** import follows the measured wrapped header instead of covering it. Product menus/notifications survive workspace review actions; keyboard Escape belongs to the active workspace disclosure first. Ordinary success feedback clears, while failure and recovery actions remain available.
- **Targets:** independently persisted proposed snapshots, numbered duplicate names, explicit local approval, stripped approval on editable copies, intended change and bounded acceptance criteria. Invalid criteria stay visible without invalidating the last committed document.
- **Exports:** deterministic JSON and TSX with preserved semantic ordering; a real compiler/render fixture; logical-pixel PNGs with correct root bounds, scroll clipping, slider styling and owned HTML product portals. Capture freezes the rendered scene before resource waits. Target bundles guard their selected snapshot and include JSON, TSX, PNG and a compact native handoff.
- **Bounded native corrections:** Recorder overlay draft/commit/cancel semantics; Settings update-check result separated from package-manager ownership; updater synthetic logs consistent with their displayed failure cause. These are source-supported corrections to the accepted reference, not new product proposals.

Detailed contracts: [Current/Lab/Targets](../../current-lab-targets.md), [document format](../../authoring-format.md), [export qualification](exports.md), [native coverage and exact source hashes](native-coverage.md).

## Required acceptance journeys

| #   | Journey                                            | Exercised evidence and boundary                                                                                                                                                                                                                         |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Current navigation and product states              | Production browser suites exercise Recorder, Editor, Settings, Diagnostics, installers/updaters and auxiliaries. Current exports no authoring overrides. Native services remain simulated.                                                              |
| 2   | Current → Lab label and spacing, Current unchanged | Real Studio edits a record label and transport gap, leaves immediately, restores after reload and compares Current.                                                                                                                                     |
| 3   | Canvas/hierarchy/inspector synchronization         | Original Inspector journey plus qualification cases verify matching selected IDs, visible controls, applied text/styles and tree keyboard navigation.                                                                                                   |
| 4   | Move/resize, zoom, undo/redo                       | Real pointer gestures at 50% and 100% compare logical bounds and JSON, one undo per gesture, redo and Escape without drift. Unit boundary cases also cover Ctrl/Cmd+Z during a gesture.                                                                 |
| 5   | Preview/Edit isolation                             | Actual product controls operate in Preview, selection intercepts in Edit, and mode switching retains selection/document.                                                                                                                                |
| 6   | Reload an edited draft                             | Browser immediate-exit/reload case plus failed/deferred-write, page boundary, journal and hydration regression tests.                                                                                                                                   |
| 7   | Older valid document                               | Existing migration/browser cases preserve overrides, original baseline identity and explicit Update & open. Unsupported/malformed original bytes remain downloadable.                                                                                   |
| 8   | JSON → fresh state                                 | Portable documents are imported into a fresh browser state and compared, including stable additions, overrides, component props, source mappings and composition.                                                                                       |
| 9   | Stable Target after more Lab editing               | Browser approval/snapshot case and persistence tests distinguish an unchanged earlier Target from a later proposal. Plain Lab and explicit Open target have separate preservation tests.                                                                |
| 10  | PNG contents/dimensions                            | Downloaded application and selected-element PNGs are decoded and pixel-tested, including scroll/slider, 50%/100% border bounds, delayed-resource mutation and portaled product menus. Representative exports were inspected directly.                   |
| 11  | React compilation/render                           | Actual emitted product, Workshop and custom TSX modules are typechecked against real imports; emitted components render and retain shared Record/Pause handlers.                                                                                        |
| 12  | Recoverable failure                                | Invalid import preserves current content; failed resources report a retryable export error; failed storage offers protected original/recovery downloads. A Target view change before capture cancels the bundle rather than producing mismatched files. |

The tests in `studio-qualification.spec.ts`, `studio-preservation.test.tsx`, `studio-review-boundaries.test.tsx`, `export-qualification.spec.ts`, `authoring-workspaces.spec.ts`, `authoring-portability.test.tsx` and `tsx-export.test.tsx` contain the concrete assertions. Existing product suites retain their behavior assertions.

## Actual verification

The final runtime is `232c62d474c188d496a20482769da6ffc1b7536f`, tree `41a371b3923540d3f8514b1e70eebf26d7034e8a`. Its parent, `e3fa612f460c56b4ea134eba05d6e790b2d29014`, contains the eight independently reviewed behavior fixes. The final code commit adds the bounded responsive-panel correction and its stronger browser assertion. Local capture builds retain the runtime identity and truthfully report `sourceDirty: true` while documentation and evidence are being prepared.

[Draft PR #2](https://github.com/Exoridus/exosnap-design/pull/2) targets unchanged main. Its Checks and description provide the final exact-head CI result and artifact links. The expected review artifact is `exosnap-design-review-pr-2`, configured for 14 days of retention. Serve its extracted contents over HTTP to review Storybook at `/` and the standalone workspace at `/studio/`.

The first [CI run on `232c62d`](https://github.com/Exoridus/exosnap-design/actions/runs/46608380996) passed strict TypeScript, ESLint and formatting. Its unit run passed 493/494 cases; the full generated-TSX compiler case took 7.577 seconds and exceeded the generic 5-second test budget. That integration case now has its own bounded 20-second budget because it semantically checks three generated modules and their actual shared import graph. The three modules, compiler options and diagnostic assertion are unchanged; no global timeout, retry or product assertion changed. Final-head CI must run all gates again. Repeated local check attempts on the shared host were killed during TypeScript checking, including one measured at 17.8 seconds and 587,532 KB maximum RSS; the successful CI check provides the independent check result for the runtime. One local three-case export repeat with the new budget completed two cases before its compiler worker was killed with SIGKILL (33.54 seconds); it does not establish a completed local compiler rerun. Scoped lint/format checks passed, and the final full formatting and 7,245 reference checks also passed.

| Gate or scoped check                                       | Observed result                                                                                                                |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm run check`                                            | Passed on the reviewed runtime in CI; final local formatting passed. Later local TypeScript repeats were killed.               |
| Full unit/component suite, one worker                      | **494/494 passed in 58 files**, 105.17 seconds                                                                                 |
| `npm run verify:references`                                | **7,245 passed**; 83 assets, 14 native PNGs, 145 components, 614 compositions, 171 native scenarios, 213 local presets         |
| Full production build on final `232c62d`                   | Storybook and standalone builds passed; existing large-chunk advisory remains                                                  |
| Complete production browser run on `e3fa612`, one worker   | **97/100 passed**, 10.2 minutes; three failures are detailed below                                                             |
| Studio qualification cases in that complete run            | **10/10 passed**, including recovery, movement/resizing, Target export, both narrow layouts and legacy/original-draft handling |
| Unchanged isolated rerun of the three failed browser cases | **3/3 passed**, 22.9 seconds                                                                                                   |
| Final responsive-panel regression at 900 px and 390 px     | **2/2 passed**, 7.1 seconds                                                                                                    |
| Standalone build after the responsive correction           | Passed in 697 ms                                                                                                               |
| Independent review of actual `e3fa612`                     | All **eight** prior findings closed                                                                                            |
| Independent review of actual `232c62d` delta               | Passed; no runtime blocker found                                                                                               |

The full unit run uses a corrected older workspace-test storage mock: its IndexedDB `update` boundary now exercises the real preservation helper. No assertion was removed. The successful focused preservation run separately covered 66 cases, including both offscreen-source preservation paths, stale saved-name races, unreadable originals and capacity without eviction.

The complete browser run remains a **97/100 run**, independently of the successful rerun:

| Full-run failure                                  | Observed failure                                              | Unchanged isolated result |
| ------------------------------------------------- | ------------------------------------------------------------- | ------------------------- |
| Light Recorder/Editor visual case                 | Worker exited with `SIGKILL` before the case ran              | Passed in 2.3 seconds     |
| Application PNG with an owned product Menu portal | 30-second test budget expired before the Escape protocol call | Passed in 7.4 seconds     |
| 15-step authoring workflow                        | Renderer reported `Target crashed` during sizing/spacing      | Passed in 11.4 seconds    |

The retained portal trace shows the menu visible at +26.460 seconds and the pixel assertions passing at +35.409 seconds. The test had already exceeded its 30-second budget when it attempted Escape; the trace contains no Escape protocol call. This supports an execution-budget explanation for that failure and does not demonstrate a menu-dismissal defect. The unchanged rerun passed. Neither these reruns nor the trace analysis establish a clean local 100/100 full-suite run.

Direct inspection of the 900 px capture found a separate, real layout defect after the full run: the Inspector covered the selected product control. A new bounds assertion failed with **241.819 px** of overlap. The final correction docks only the active panel at 761–1100 px, keeps the single overlay at widths of 760 px or less, and uses the measured wrapped-header height. The strengthened 900 px test and the existing 390 px test both passed. The 390 px view is qualified for review/navigation, not detailed mobile authoring. An intermediate full Storybook rebuild was interrupted during transformation on the shared host; the subsequent serial full build of final `232c62d` passed. All after images were refreshed from that runtime, and direct plus independent image review confirmed that the selected control remains fully visible beside the docked Inspector at 900 px.

Earlier focused capture verification on `bb28161` passed all four PNG cases in 17.0 seconds without retries or crashes. The Target/font-loading guard passed separately in 3.1 seconds; its first attempt stalled before the application viewport appeared and never reached the scenario. These are historical scoped results, not replacements for the complete-run accounting above.

The new inline validation text has a calculated WCAG sRGB contrast ratio of 10.22:1 against the panel background (10.88:1 against the field background). Existing workspace accent/focus color has 10.34:1 against the panel. This verifies those colors, not a blanket accessibility certification. Keyboard checks exercise menus, tree selection, import, approval and gesture cancellation.

Runtime: Node 24.22.3, npm 11.19.1, Chromium 158.0.8127.0. Heavy local gates ran serially with one test worker because the shared host had intermittent renderer stalls. No assertion or retry configuration was relaxed.

The initial baseline passed 360 unit/component tests in 48 files, strict TypeScript, ESLint, reference integrity and both production builds. Its existing formatting defect in `tests/studio-toolbar.ts` was corrected without changing the assertions.

The first implementation checkpoint passed 467 tests in 57 files, `npm run check`, 7,245 reference checks and Storybook/standalone builds. A focused affected browser run passed 29 cases. The later complete local run on that checkpoint passed 90/97: six failures reported a crashed renderer, and one slider assertion stopped receiving browser snapshots. The isolated unchanged slider test then passed; the retained trace is consistent with an execution stall, but that does not make the original run green. Earlier exploratory runs also exposed two actual UI defects (import/header overlap and workspace actions dismissing a product notification), which were fixed and retested. No product assertion, pixel threshold or required gate was removed.

The independent source review of exact `0c98ef6` found four important defects: first-save draft ownership, plain Target→Lab replacement, mutable capture during resource awaits and omitted product menu portals. All were reproduced or backed by reachable source paths, then addressed with focused regressions. Five draft-transition tests failed before the fix and passed afterward. Both new capture tests failed against the old build on the intended pixels. The two smaller findings—criteria validation and undo during a gesture—have direct regression tests. The follow-up review of `bb28161` closed those six findings and identified two further preservation gaps: omitted offscreen mappings in automatic copies, and stale cached names being passed to replacement-oriented storage. Both paths now use portable snapshots and a dedicated atomic insert-or-reuse operation. Two offscreen/reload tests failed before the metadata fix; 11 of the 14 new storage-boundary cases failed against the replacement-oriented baseline. Independent review of actual `e3fa612` closed all eight findings. The later responsive-panel change has its own bounds regression and capture evidence, and does not extend native visual acceptance.

## Comparable visual evidence

All paired workspace images use the standalone `/studio/` route, dark/aqua/German, logical 1280 × 800, Fit scale, device pixel ratio 1 and the initial deterministic scenario, except the Editor pair which uses `edit/edit-media`. They use a fresh browser context with no prior saved experiments. The Lab and constrained-width pairs select RecordButton. [Capture provenance](capture-provenance.json) pins the before/after source commits, conditions and image SHA-256 values. These are browser screenshots, not new native captures.

| Surface                  | Browser viewport | Before                                   | After                                  |
| ------------------------ | ---------------- | ---------------------------------------- | -------------------------------------- |
| Current reference        | 1440 × 900       | [before-current.png](before-current.png) | [after-current.png](after-current.png) |
| Lab editing              | 1440 × 900       | [before-lab.png](before-lab.png)         | [after-lab.png](after-lab.png)         |
| Complex Editor screen    | 1440 × 900       | [before-editor.png](before-editor.png)   | [after-editor.png](after-editor.png)   |
| Constrained laptop width | 900 × 768        | [before-narrow.png](before-narrow.png)   | [after-narrow.png](after-narrow.png)   |

An additional [390 × 844 review view](after-mobile-review.png) checks narrow navigation and overview; it does not qualify detailed mobile authoring. A [Target view](after-target.png) shows the proposed handoff example. [Capture settings](after-capture-settings.json) record measured logical dimensions and overflow. The full logical product remains available through Fit/scroll rather than collapsing all native controls into the browser's narrow width. At 900 px, the active panel occupies its own docked column so the selected product control remains reachable.

The [actual Settings PNG pair](exports.md#actual-settings-exports) records a separate like-for-like export correction. Pixel checks distinguish slider-track/thumb rendering and the accidental extra scrollbar. They do not establish native text rasterization parity.

## Inspectable Target example

[recorder-target-example.zip](recorder-target-example.zip) is downloaded through the real Target bundle action. It proposes the German action label **Aufnahme starten** and a **24 px** transport gap, with three acceptance criteria and explicit source provenance. It remains **Proposed**, not maintainer-approved. Its `design.json`, `Design.tsx`, `screenshot.png` and `HANDOFF.md` reconstruct and explain that snapshot. The [extracted screenshot](target-example.png) is provided for inspection; the ZIP is retained without rewriting its generated files.

Independent archive inspection verified all four entries and their CRCs, fixed `1980-01-01 00:00:00` timestamps, and a **1280 × 800** PNG. The final-runtime download has SHA-256 `85cdb1230c4564394a3e3b8a3b8ed57a35552140c3bcfc5e8d4f39e272fd7dd6`, identical to the earlier example. The JSON, handoff and image retain the proposed German label and 24 px gap. The separate [long German label PNG](exports/long-german-label.png) is **260 × 78** pixels and shows three readable lines; its measured bounds are recorded in the capture settings. These are inspected browser exports, not accepted native captures.

## Remaining limits and acceptance

- **Maintainer visual acceptance is outstanding.** Keep the PR Draft; do not merge main, deploy the default site, mark a proposal approved or advance Current automatically.
- Exact-head CI qualification and the review artifact are separate external gates linked from [Draft PR #2](https://github.com/Exoridus/exosnap-design/pull/2). The failed complete local browser run and successful isolated reruns remain separate evidence.
- **Native Windows execution and new accepted release captures were unavailable.** All 145 component and 614 reference-composition visual statuses remain `not-qualified`; all 11 screens remain partial. The existing 14 reviewed native PNGs retain their original provenance.
- Coverage remains 213 local presets, 174/219 explicitly linked native families and 45 reference-only families. The native report distinguishes partial implementation, approximation, missing active behavior, inactive source counterparts and absent exact reference states.
- Recording, encoding, installation, elevation, devices, native filesystem access and crash recovery are deterministic browser simulations. No real OS operation is claimed.
- JSON/TSX reproduce the configured composition and authored design values. They do not serialize arbitrary Editor/media sessions, elapsed clocks or all transient menus. React export requires this repository's shared runtime/styles/assets and is not generated QML.
- PNG is qualified in Chromium for same-origin DOM/SVG and owned HTML product menus. OS-native popups and cross-origin media are outside it. Application PNG preserves the visible scroll viewport; it does not stitch the full scrollable document.
- Structural reparenting is intentionally limited to added Lab components and supported containers; existing stateful native product ownership remains application-controlled.
- Browser-local approval is a named declaration, not authenticated repository approval. If both browser stores fail, an in-memory recovery requires the tab to remain open until exported.
