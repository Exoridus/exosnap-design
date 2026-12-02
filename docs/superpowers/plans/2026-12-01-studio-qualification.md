# ExoSnap Design Studio qualification plan

This is the selected #2 candidate’s historical plan. The active consolidation decisions and remaining gates are in [the reconciliation record](../../studio-consolidation-2026-12-01.md). Exact copies of both original plans are preserved by [the evidence manifest](../../evidence/studio-qualification-2026-12-01/history-manifest.json).

**Goal:** Inspect Current, preserve a small Lab experiment, create an independent Target and export a reliable implementation reference.

**Authority:** The maintainer's 2026-12-01 assignment authorizes autonomous implementation and Draft PR publication. It requires preserving existing compact navigation and native identity, keeping implementation in this repository and leaving main/publication unchanged until visual acceptance.

**Initial design commit:** `7249023849b053b51e8525f30b520d1ffcd8bfd0`.
**Native source:** released v0.11.0, `cee33654a26bb10e3ad020e62f75e2c4756d337b`.
**Historical captures:** `69a17774178de752f59305330ba05a3a8ec08a8a`.

## Architecture and decisions

Keep React, Storybook, shared product compositions, stable Editable identities, the version-1 document and existing IndexedDB keys. Extend the existing contracts, rather than introduce another editor or persistence service. Native sources remain read only. The existing CI deployment guards remain intact; PRs receive a downloadable production build.

Current stays interactive but has no authoring overrides. Lab retains reversible authored changes. Targets are separately persisted snapshots with explicit proposed/approved metadata; creating another Target must never replace a previously approved snapshot. Approval records are local maintainer declarations, not authenticated repository actions. Returning an approved Target to Lab creates an editable proposal and does not carry its approval to future changes.

Preserve the single contextual toolbar. Add panel disclosure and compact Target actions there; do not introduce status ribbons. Failed persistence must preserve earlier data and offer a retry/export path. Workspace and simulation navigation must not claim an authored edit occurred.

## Tasks and ownership

- [x] Recover exact refs, dependencies, storage and before captures. Root owns an isolated clone; baseline capture worktree stays immutable. No preexisting files are deleted. The initial format gate reports a preexisting formatting error in `tests/studio-toolbar.ts`; fix it in the candidate.
- [x] Persistence agent: reproduce overlapping saves, unreadable records and limit eviction; implement atomic record-preserving updates in `src/inspector/persistence.ts` and meaningful tests. Root integrates draft-load/save failure guards and lifecycle flushing in StudioEditor.
- [x] Root: add validated optional Target metadata, unique immutable target names, approval transitions and deterministic native handoff. Test old documents, malformed metadata, repeated saves, snapshot independence and review state.
- [x] Root: cancel continuous gestures without history drift, preserve selection across Preview/Edit and add accessible collapsible panels/tree keyboard navigation. Test document and visible behavior at multiple scales and constrained widths.
- [x] Export agent: verify actual PNG content, dimensions, fonts/assets, scrolled content and selected elements; verify actual generated TSX with the TypeScript compiler and a rendered shared composition. Add deterministic serialization without changing CSS declaration order.
- [x] Native coverage agent: compare accepted source, fix the overlay draft/commit/cancel mismatch and independent update ownership/status, then update only evidence-backed coverage.
- [x] Root: exercise all twelve requested acceptance journeys, inspect before/after screenshots, run check/unit/reference/browser/Storybook/production gates, build the reviewable production output and update coverage/continuation. Preserve the distinction between the 97/100 complete local browser run and successful isolated repeats.
- [x] Obtain an independent review of the actual candidate commit, resolve confirmed findings, push coherent commits and open [Draft PR #2](https://github.com/Exoridus/exosnap-design/pull/2) targeting main. No merge or default deployment. Exact final-head CI and its review artifact are tracked on the PR.

## Review focus

- An unreadable or newer-version storage record survives a later successful save.
- Leaving Lab before the debounce expires preserves the last completed edit; cancelled gestures never become saved changes.
- Duplicate names and repeated Target creation cannot mutate an older snapshot or transfer an approval to changed content.
- Keyboard navigation in the layer tree does not nudge product geometry; typing keeps ordinary input undo behavior.
- Exported pixels and TSX reproduce the requested composition at logical dimensions; missing resources fail explicitly and can be retried.

## Verification ledger

- Baseline: 360 unit/component tests passed in 48 files. Strict TypeScript and ESLint passed; Prettier reported `tests/studio-toolbar.ts`. Storybook and standalone production builds passed. Capture evidence and remaining gates are recorded with the qualification report.
- Supporting files referenced by the installed frontend skill (`references/app-screens.md`, inspector scripts) are unavailable in its package. Use the existing design language plus actual Chromium capture and interaction review; do not claim that skill's unavailable inspector ran.

- Review-fix checkpoint `bb28161e15f5df66c54330f78ef24bf965797554`: full check passed, 476 tests in 58 files passed, 7,245 reference checks passed, Storybook and standalone builds passed.
- Final runtime `232c62d474c188d496a20482769da6ffc1b7536f`: 494 unit/component tests in 58 files passed; Storybook and standalone builds passed. The full browser run on parent `e3fa612` passed 97/100; the three unchanged isolated repeats passed 3/3. The final responsive regression passed 2/2 at 900 px and 390 px. All twelve requested journeys have concrete evidence in the [qualification report](../../evidence/studio-qualification-2026-12-01/README.md).
- Independent review closed all eight behavior findings on `e3fa612` and found no concrete blocker in the actual final runtime delta `232c62d`. Independent image review confirmed that the final 900 px Inspector no longer covers the selected RecordButton. Maintainer visual acceptance and native pixel qualification remain outstanding.
