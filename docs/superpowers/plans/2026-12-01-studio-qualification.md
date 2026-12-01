# ExoSnap Design Studio qualification implementation plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans for the owned tasks below. The maintainer's full assignment in this conversation authorizes autonomous implementation and Draft PR publication.

**Goal:** Make the existing product reference and design workspace reliable for inspecting Current, editing Lab, preserving Targets and exporting implementation evidence.

**Architecture:** Keep React, TypeScript, Storybook, the semantic Editable registry, version 1 portable documents and local IndexedDB storage. Correct lifecycle boundaries and export behavior in the existing layers. Preserve the recent contextual toolbar and released native baseline.

**Tech stack:** Existing locked Node 24, React, TypeScript, Vite, Storybook, Vitest and Playwright.

**Spec:** Maintainer assignment dated 2026-12-01 in the initiating conversation; repository AGENTS.md and docs/current-lab-targets.md supply the existing contracts.

## Global constraints

- Write only Exoridus/exosnap-design on work/studio-qualification-20261201. Main and the default published site remain unchanged pending visual acceptance.
- Initial design main: 7249023849b053b51e8525f30b520d1ffcd8bfd0.
- Accepted native source: cee33654a26bb10e3ad020e62f75e2c4756d337b; historical screenshots: 69a17774178de752f59305330ba05a3a8ec08a8a. Never substitute native next.
- Preserve existing drafts, storage keys, stable identities, original assets and unrelated work.
- One product implementation per component; independent theme, accent, locale, viewport and scenario.
- Real operating-system operations remain simulations. Native visual parity is not established by browser tests.
- No backend, broad dependency upgrades, automatic Target approval or main deployment.

## Review focus

- Delayed or failed hydration must never overwrite recoverable local work.
- Product simulation and navigation must not mutate saved design snapshots or create false unsaved states.
- Targets must preserve source, reproduction configuration and proposed/approved status independently of subsequent Lab changes.
- Cancelled gestures, text-field shortcuts and changes in scale must preserve document/history consistency.
- Captured PNG edges, assets and scroll state and emitted TSX semantic compilation must match the actual export contract.

### Task 1: Recover baseline and browser evidence

**Files:** docs/evidence/studio-qualification-2026-12-01/, existing scripts and test configuration.

- [ ] Record local/remote refs, open PRs, worktrees, authentication and resources.
- [ ] Reuse locked cached dependencies in an isolated clone on available storage; do not remove other sessions' files.
- [ ] Run baseline checks and capture Current, Lab editing, Editor and constrained-width before views at fixed settings.
- [ ] Preserve the contextual toolbar, existing source provenance and valid user experiments.

### Task 2: Persistence, document lifecycle and Targets

**Owned files:** src/inspector/StudioEditor.tsx (document state and persistence), src/inspector/persistence.ts, src/inspector/format.ts, src/inspector/document.ts, src/inspector/types.ts, src/targets/persistence.ts, src/workflows/Workbench.tsx (state boundaries), focused authoring unit tests.

**Interfaces:** Preserve existing exported document and storage entry points. Add optional, validated Target metadata with default proposed status for older targets. Root integrates any later editing UI changes after this task releases shared files.

- [ ] Reproduce failed/delayed hydration data loss, live-scene export drift and malformed scalar imports with tests before correction.
- [ ] Preserve unreadable saved bytes and expose recovery/retry; retain compatibility with valid v1 and explicit legacy-baseline migration.
- [ ] Separate simulation/navigation from authored changes and history. Snapshot explicit reproduction context on meaningful authoring or Target creation.
- [ ] Preserve immutable Target content and source metadata, deterministic export, unique naming/duplication, truthful local save feedback and explicit proposed/approved state.
- [ ] Verify affected authoring suites and record exact behavior/remaining integration needs.

### Task 3: Trustworthy PNG and TSX exports

**Owned files:** src/inspector/capture.ts, src/inspector/tsx.ts, export-specific tests and scripts. Coordinate any package/workflow changes with root.

**Interfaces:** Existing capturePNG(element) returns actual PNG plus logical dimensions; tsxSuggestions(document) produces a repository-native replay. Target handoff consumes the saved document and its validated status.

- [ ] Reproduce content-box clipping and scrolling/SVG issues using actual browser raster output before fixing.
- [ ] Preserve font/assets, logical dimensions and selection exclusion; report actual resource/export failures.
- [ ] Add semantic TypeScript/import-resolution compilation of representative emitted TSX and retain rendered replay checks.
- [ ] Provide compact deterministic native handoff using existing document/source conventions; clearly state unsupported native/runtime conversion.
- [ ] Inspect emitted files and verify export regression cases.

### Task 4: Contextual editing and interface qualification

**Owned files:** src/inspector/ToolbarPopover.tsx, src/inspector/inspector.css, src/workflows/workbench.css, dedicated browser tests; StudioEditor interaction/UI sections only after Task 2 releases ownership.

- [ ] Inspect baseline browser views and correct concrete menu, focus, panel and constrained-width defects.
- [ ] Allow hierarchy and properties to collapse without losing selection or edits; keep Current preview dominant and one primary header.
- [ ] Verify Preview/Edit isolation and selection; fix gesture cancellation and zoom/history drift where reproduced.
- [ ] Keep ordinary success feedback quiet and provide useful error/recovery actions.
- [ ] Capture comparable after views and exercise keyboard-only operation.

### Task 5: Source-backed product coverage

**Owned files:** source-backed product component/window fixes and focused tests, references/scenario-support.json only when a new initializer is proven.

- [ ] Verify exact pinned native hashes and classify faithful/partial/approximate/missing behavior honestly.
- [ ] Correct high-value supported journey discrepancies, prioritizing reversible scene gestures, dialog keyboard behavior and device/audio routing.
- [ ] Exercise DE/EN, disabled/error/empty states and constrained dimensions for changed surfaces.
- [ ] Update coverage with exact evidence without claiming full native visual parity.

### Task 6: Integration, review and Draft PR

**Files:** .github/workflows/pages.yml, docs/coverage.md, CONTINUATION.md, docs/evidence/studio-qualification-2026-12-01/.

- [ ] Run check, unit tests, reference verification, production/Storybook builds and complete browser journeys; resolve concrete failures.
- [ ] Upload a reviewable PR build artifact without invoking main deployment.
- [ ] Commit coherent changes and obtain independent review of the actual candidate commit; fix confirmed findings and reverify affected behavior.
- [ ] Push branch and open Draft PR against main with exact refs, evidence, before/after screenshots and explicit acceptance items.
- [ ] Deliver concise German report separating implemented, verified and unverified behavior.
