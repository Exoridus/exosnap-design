# v0.12 product Targets implementation plan

**Goal:** Make the merged Studio a usable source-backed v0.12 implementation workspace while preserving released Current and existing authored documents.

**Architecture:** Extend the existing shared product components and deterministic reducers. A validated optional development reference selects the pinned native development contracts; the accepted document baseline remains v0.11. Built-in proposed Targets use the existing Target selector, Lab, capture, replay and handoff paths. They do not occupy or overwrite user storage.

**Tech stack:** Existing React, TypeScript, Storybook, Vite, IndexedDB, Vitest and Playwright; no new dependencies.

**Spec:** The maintainer's “ExoSnap Design — v0.12 Product Reference & Design Target Completion” assignment in this session, together with `AGENTS.md` and `docs/current-lab-targets.md`.

## Constraints and decisions

- Write only Exoridus/exosnap-design; native ExoSnap is read-only.
- Start from merged Studio `d82c6fdacfbf0ae6c07ed9b8671eb3f6f9c482aa`.
- Current stays at `cee33654a26bb10e3ad020e62f75e2c4756d337b`; historical captures retain their own source identity.
- Development evidence is pinned to next `6eeebec5f805cac09e342285cc8f029ba61b2c6c`. Observed contracts need not have been introduced in that revision.
- Preserve v1 documents, stable IDs, storage keys, original evidence, Target approvals and independent Lab drafts.
- Use explicit development metadata, not a silently changed baseline or an inferred current product version.
- Extend existing components and reducers; do not introduce another simulator or authoring system.
- Keep built-in Targets proposed. Editing creates a Lab copy; approval and deletion apply only to saved local snapshots.
- Browser interactions and source inspection establish only the stated simulation behavior. No native execution, deployment, merge or human acceptance is claimed.

The requested autonomous implementation supplies execution authorization. Routine implementation choices and source-backed defaults are made in this branch without an additional design approval stop.

## Review focus

- A v0.12 Target cannot leak development behavior into Current on navigation or reload.
- Opening a built-in Target in Lab must preserve an existing experiment, including failed storage writes.
- Imported development references must reject unknown commits and unregistered development scenes before replacing the live document.
- A failed, cancelled or stale project save must retain the previous saved project and recoverable work.
- Diagnostics must distinguish permissions, collector availability and actual sample availability.
- JSON, TSX, PNG and handoff must identify and reproduce the same Target state and source revision.

## Task 1 — Explicit development provenance and reusable Target catalog

**Files:** `src/targets/developmentReference.ts`, `src/targets/development.ts`, `src/targets/catalog.ts`, `references/development-v012.json`, `src/inspector/types.ts`, `src/inspector/format.ts`, `src/targets/handoff.ts`, `src/inspector/tsx.ts`.

**Interfaces:** Optional `DesignDocument.development = { version: '0.12', sourceCommit: string }`; `useDevelopmentTarget(): boolean`; catalog entries contain a stable ID and a validated proposed document. Existing document baseline and Target APIs remain unchanged.

- [x] Add failing parser/provenance and handoff tests; reject unknown development source identity and undeclared development states.
- [x] Implement the validated metadata, source inventory and shared development hook.
- [x] Create proposed built-in Setup, project/recovery, diagnostics and multi-track Targets with exact source links and acceptance criteria.
- [x] Verify deterministic JSON/TSX/handoff preservation and unchanged legacy/current documents.

## Task 2 — Setup and privileged diagnostics workflows

**Files:** Existing `src/windows/auxiliary/InstallerWindow.tsx`, `installer.ts`, auxiliary CSS, and `src/windows/diagnostics/` with focused tests.

**Interfaces:** Development context gates all new behavior. Setup uses `v012-` scenes; Diagnostics exposes optional admin policy and controlled companion state/dispatch to AppShell, with standalone fallback.

- [x] Reproduce missing Current-user, prerequisite, scope-conflict, denied and external-owner branches in focused tests.
- [x] Extend existing installer decisions, progress, cancellation and ownership semantics from native sources.
- [x] Model optional collector states and evidence-aware readouts; test off/on retry, decline, failure and stop.
- [x] Verify old installer and diagnostics cases remain unchanged.

## Task 3 — Projects, recovery and multi-track editing

**Files:** `src/mocks/editor.ts`, `src/windows/Editor.tsx`, `src/windows/editor/`, editor CSS and focused tests.

**Interfaces:** `createEditorState(scenario, development = false)` and `LOAD` with optional development flag; existing controlled Editor API stays intact.

- [x] Add failing tests for save transactions, conflict, failed writes, retained recovery and media relinking.
- [x] Extend the existing model/UI with source-backed failure/retry/cancel paths and explicit save ownership.
- [x] Exercise native-style multi-track operations through the same editor.
- [x] Verify v0.11 fixtures and numeric edit/undo boundaries remain intact.

## Task 4 — Studio integration, accessibility and state authoring

**Files:** `src/inspector/StudioEditor.tsx`, `src/workflows/Workbench.tsx`, `src/windows/AppShell.tsx`, inspector/workbench CSS, bounded PropertyInput correction and focused tests.

- [x] Make built-in Targets discoverable in the existing Target selector and empty state.
- [x] Preserve independent Lab work when opening, editing and saving a development Target.
- [x] Expose named reproducible development states through existing navigation; authored state changes remain explicit and undoable.
- [x] Keep built-in proposals immutable and distinguish accepted source baseline from development evidence in the UI and exports.
- [x] Verify keyboard-only operation, labelled import controls, responsive panels and draft-safe numeric authoring.

## Task 5 — Qualification and Draft PR

**Files:** Existing browser tests plus new v0.12 journeys, reviewed evidence and concise updates to existing README/continuation/coverage guides.

- [x] Record representative before captures and verify the unmodified baseline suite/build.
- [x] Run `npm run check`, `npm test`, `npm run verify:references`, `npm run build`, and the complete production Chromium suite. Local qualification passed 622 unit/component tests and 157 browser cases; exact-head hosted qualification is linked from the Draft PR.
- [x] Open and inspect desktop, constrained-width and phone review captures; verify actual exported Target PNG/JSON/TSX/ZIP. The committed evidence retains 21 final-run images, five starting captures and the downloaded bundle with source/file identities.
- [x] Obtain independent source review, fix material findings and run the corresponding regressions.
- [x] Prepare qualified commits and the concrete Draft PR handoff; publish the review branch and create [Draft PR #4](https://github.com/Exoridus/exosnap-design/pull/4) against main through GitHub. The local Git client had no write credentials; the connected GitHub API preserved each published file tree, and the local branch was reconciled to those published commit identities without changing file contents.

## Observed baseline

The starting checkout passes 536 unit tests in 63 files and both production builds. Existing bundle-size warnings are present. Native source and accepted Current identity remain separate.
