# Continuation — ExoSnap Design

Session checkpoint: 2026-12-01. Repository `Exoridus/exosnap-design`; consolidation branch `integration/studio-consolidation-20261201`; [Draft PR #3](https://github.com/Exoridus/exosnap-design/pull/3), targeting unchanged `main` at `7249023849b053b51e8525f30b520d1ffcd8bfd0`. Keep the final PR Draft pending complete exact-head qualification and maintainer visual acceptance. No default-site deployment is requested.

Read [README](README.md), [architecture](docs/architecture.md), [coverage](docs/coverage.md), the [consolidation record](docs/studio-consolidation-2026-12-01.md) and [review instructions](docs/preview-review.md) before continuing.

## Current integration

The selected implementation is PR #2 at `174ae2ff081cd88ce6cb9fc5ad66476b04acc512`. Unique behavior and tests from PR #1 at `3805dc3e67b1c6f44fbdea1627aa611d942b6c58` are reconciled into it, with one active editor, panel model, capture implementation and native handoff. The reconciliation record maps all 32 overlapping paths plus unique source/test paths.

Reconciled behavior includes keyboard/popup ownership, scalar validation, no-op history, direct SVG/text scrolling and sticky capture, authored-versus-runtime preview isolation, explicit undoable appearance changes, once-on-release window resizing, protected-draft retry/replacement, native handoff mapping and selection tracking through ancestor transforms. #2's atomic preservation, recovery journal, malformed-record retention, immutable Target snapshots, named approval, source-ancestor pruning and stale-operation protection remain.

The ten original #1 lifecycle cases, seven native handoff cases, three history cases, two popover cases, six capture browser cases, seven Studio browser cases and four persistence browser journeys are retained or reconciled against the selected UI/schema. Additional tests cover scalar/keyboard boundaries, canonical source-free import ordering and storage/recovery races. Original #2 suites remain.

## Source and evidence identity

Current still follows released ExoSnap v0.11.0 at `cee33654a26bb10e3ad020e62f75e2c4756d337b`. Native screenshot evidence remains historical at `69a17774178de752f59305330ba05a3a8ec08a8a`. No source revision is relabeled, and Current's contextual header is retained.

[The history manifest](docs/evidence/studio-qualification-2026-12-01/history-manifest.json) preserves 102 files / 3,084,354 bytes from both original PR trees. Original continuation reports, plans, READMEs, audits, PNGs, generated exports and capture manifests remain byte-identical. CI verifies their Git blob identities; active source and tests remain under the full lint/type/format/unit/reference/build/browser gates.

Current-source screenshots belong to their exact CI head and are separate from that history. The normal browser suite records six named review PNGs and a source/hash receipt, including the actual PNG bytes from an exported Target ZIP. Job-log chunks allow independent image inspection when artifact extraction is unavailable. Synthetic local approval in a fixture is not human acceptance.

## Qualification checkpoints and next gate

The last fully green pre-lifecycle checkpoint was `635105b2450330aa62038401805abdb1180125d6`, [run 46636956891](https://github.com/Exoridus/exosnap-design/actions/runs/46636956891): 513 units, 7,255 reference checks, both builds and 111 Chromium browser cases passed.

At `171f02b3d33497697c2f7c9d8fea28fd1c13939b`, [run 46640980883](https://github.com/Exoridus/exosnap-design/actions/runs/46640980883) passed static checks, all 536 units in 63 files, reference checks and builds, then 116/118 browser cases. The failures were an import test trying to dismiss an already-closed error and selection drift after narrowing the host. The next reviewed checkpoint `f8e4551a8c09cd198d05e62eeb6ff0a62cc3a59a` corrected both without weakening geometric assertions and added inspectable current-source captures and the four original persistence journeys. [Run 46642734928](https://github.com/Exoridus/exosnap-design/actions/runs/46642734928) passed all checks, 536/536 units, 7,255 references, both builds, 122/122 browser cases and all six current-image receipts. Review artifact 15484654878 and browser artifact 15484704710 are linked in the reconciliation record. Subsequent history/documentation integration requires its own full exact-head run; do not transfer the earlier pass to a changed head.

The local executor became unavailable after process termination. Later changes were independently source-reviewed and published through guarded, non-force branch updates; no later local execution is claimed.

Before retiring #1/#2, verify that the final exact tree contains every mapped behavior/test and every manifest file and that the full hosted run passes. Keep #3 Draft for the maintainer's workflow and visual acceptance. All 145 components and 614 reference compositions remain visually unqualified; all eleven screens remain partial. A local Target approval or browser screenshot never advances Current, merges a PR or deploys the default site.
