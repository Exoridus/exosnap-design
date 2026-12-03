# Continuation — ExoSnap Design

Session: 2026-12-03. Write scope is `Exoridus/exosnap-design`; branch `feat/v012-product-targets` targets `main`. Work starts from merged Studio consolidation `d82c6fdacfbf0ae6c07ed9b8671eb3f6f9c482aa` (PR #3). Keep PR #4 Draft for maintainer review. No merge, native modification or default-site deployment is authorized by this checkpoint.

Read [README](README.md), [architecture](docs/architecture.md), [coverage](docs/coverage.md), [workspace guide](docs/current-lab-targets.md) and [preview instructions](docs/preview-review.md) before continuing. The [implementation plan](docs/superpowers/plans/2026-12-02-v012-product-targets.md) records scope and constraints.

## Source and workspace identity

- Current remains released ExoSnap v0.11.0 at `cee33654a26bb10e3ad020e62f75e2c4756d337b`.
- Native captures remain historical at `69a17774178de752f59305330ba05a3a8ec08a8a`.
- Development Targets inspect native `next` at `6eeebec5f805cac09e342285cc8f029ba61b2c6c`; [38 file identities](references/development-v012.json) record exact bytes/hashes. Some contracts predate v0.12.
- Optional `DesignDocument.development` is validated separately from `baseline`. Existing version-1 formats, storage/recovery keys and stable IDs remain.
- The 26 built-in proposals do not write user Target storage. Open in Lab preserves existing work; Save as Target creates an independent proposed local copy. Built-ins cannot be approved or deleted. Current never receives development metadata.

The original [102-file evidence manifest](docs/evidence/studio-qualification-2026-12-01/history-manifest.json) and historical contents remain byte-identical. Do not relabel their images or transfer a previous run's qualification to a changed head.

## Implemented product workflows

Setup/Updater use the existing installer reducer and window: current-user/all-users scope, runtime prerequisite, permission refusal, scope conflict, external ownership, protected user-data removal, cancellation, protected finishing and verified-package retry.

The existing Editor models immutable project save operations, disk conflicts, failed writes, cancellation, stale consent, retained interrupted-edit recovery, validated missing-media relinking and linked multi-track operations. Opening/recovery clears monitoring-only Solo and collapsed track layout; merely saving preserves live choices. A recovered project remains untitled until explicit successful save. Separate project-setting and workspace revisions prevent stale consent without invalidating unrelated track/relink reviews.

Recording recovery shares the existing overlay. Cancellation remains busy until worker settlement. Failed/cancelled candidates remain available; successful finalization or confirmed deletion removes only the affected recording. Continue reports a simulated resume request.

Optional Diagnostics state belongs to AppShell, so Settings navigation retains collection. Permission policy, missing/declined/failed companion, waiting and measured evidence remain distinct. Off, policy changes and application Close stop collection; changing policy back to Ask does not implicitly start it. Browser timings and samples are deterministic fixtures.

## Authoring and exports

Bundled Targets use the existing catalog selector, Lab, history, persistence, capture, DesignReplay and handoff. Explicit development surface/state changes are authored undo transactions; ordinary runtime transitions retain the saved deterministic initializer. Source mappings are enriched after the destination canvas registers, without another undo step or lost saved viewport.

Unsupported shared/imported scenes are rejected explicitly. Unsupported stored draft/recovery bytes remain protected and downloadable. Source-free restores cannot capture the previous canvas's mappings. Numeric editing retains intermediate negative-fraction drafts through canonical echoes. Narrow layer-tree arrows preserve navigation; Enter/Space opens and focuses the inspector.

JSON, TSX and handoff identify both released baseline and development evidence. PNG records the rendered state and is associated with that provenance through the bundle or review manifest. TSX uses repository-native components; semantic compilation covers all built-in Target exports. Actual browser ZIP downloads are inspected for document equality, source links, scene identity and PNG dimensions. Native source links use development commit only for inventoried paths; other component mappings retain released provenance.

## Independent review corrections — 2026-12-03

The [review record](docs/v012-review-corrections-2026-12-03.md) describes corrections found by inspecting all 26 Targets in both themes and downloading their actual bundles from the previously qualified clean head `2d689dd30a903b3d6aa6d87031830edd9d429016`.

Setup Manage glyphs retain native 16/12 px sizing; command and Diagnostics disclosure names include their visible detail; Notice uses valid status/alert semantics. Development-only installer layout uses unscaled offsets so Fit cannot shrink the logical canvas or inflate it through transformed-coordinate rounding. Bundle capture checks existing race guards, restores saved dimensions without resetting the initialized product, and checks the resulting canvas at the synchronous capture boundary. `DesignReplay` preserves authored dimensions while its real product handlers and appearance callbacks remain live.

Pre-commit integration qualification passed all 624 unit/component tests in 77 files and all 170 browser cases with two workers and zero retries (Chromium 158.0.8127.0). The 20 focused browser cases passed first after the final corrections, including both custom-size exports, exact Fit dimensions, command glyph sizes and both-theme accessibility cases. Both production builds passed. The reference gate passed 7,496 inventory checks, all 38 pinned native files were independently verified against exact Git objects, and all 102 historical evidence files remained unchanged. An earlier concurrent local unit run hit one existing autosave/hydration wait; its unchanged six-case file and then the full 624-case serial run passed. No assertion, timeout or test set was weakened.

The final commit must receive its own hosted full qualification; the exact head, run and artifact identities are maintained on [Draft PR #4](https://github.com/Exoridus/exosnap-design/pull/4). A fresh clean-head review package supplies all 26 states in both themes, all 26 real portable bundles, the interactive build and a direct-open screenshot index. Its manifest records the actual source, browser and file hashes. Earlier images below remain historical and do not qualify the corrected candidate. Maintainer visual and workflow acceptance is still pending.

The first correction checkpoint `cc4934a2a84d0f511b1efca458cda4a5ba62f606` was then audited across all 26 saved German-language proposals. Every ZIP matched its saved canvas and source, but the three recording-recovery states in both themes exposed a localized visible-name mismatch: **Abschließen** was absent from the accessible name. The follow-up changes that German name to include the visible action and recording filename. All six added browser regressions failed on the earlier build before the correction; these six cases expanded the 170-case matrix to 176 before the additional project-locale checks below. The final clean-head package preserves full axe incomplete-node records for manual inspection and does not claim complete accessibility conformance.

The same German visual review found English project-error bodies beneath German dialog titles. Development-only rendering now localizes all six known error kinds while preserving the raw model detail, English display, released Current and unknown-kind fallback. Four translations come from the exact pinned native German catalog; the review record gives its additional path/revision/hash evidence without adding it to the original 38-file receipt. Fixture-specific write-failure and stale-workspace messages remain identified as fixture copy. Eight locale/fallback unit cases and two live locale-switch browser cases make the final defined suites 632 units in 78 files and 178 browser cases; the final hosted gate must qualify that exact source.

## Earlier implementation qualification and evidence

The implementation is published in [Draft PR #4](https://github.com/Exoridus/exosnap-design/pull/4), targeting `main`. The [committed preview evidence](docs/evidence/v012-product-targets-2026-12-02/README.md) contains five starting captures, 21 inspected final-run PNGs, the actual downloaded Target ZIP and source/file hash records. These images identify clean implementation commit `8bb245f4bc8bced7da28b012163d75735b1f0d3a`; subsequent test/documentation/evidence changes retain that capture identity.

Local integration qualification passed 622 unit/component tests in 76 files, TypeScript/ESLint/Prettier, both production builds, 7,535 reference checks including every development file's native bytes, and all 102 historical files unchanged. The clean production-browser capture run passed all 157 then-defined cases without retries. The initial hosted run passed all unit/build/reference gates and 156 browser cases directly; its 26-export catalog walk passed on retry. Inspection of that trace found ten downloads in under one second and a dropped eleventh request, consistent with Chromium's per-frame burst limiter. The catalog checks now run in three isolated cases of 9/9/8 exports, preserving every assertion and making the complete browser suite 159 cases. No product behavior, timeout or browser security setting changed for that correction. The latest exact-head hosted run and review artifacts are linked from the Draft PR.

The catalog follow-up passed 30 repeated cases with two workers and zero retries in 51.2 seconds, exercising 260 real JSON downloads. The complete source is gated by TypeScript, ESLint, Prettier, unit/component tests, reference integrity, unchanged history, both production builds and the full Chromium suite. Local large-suite runs may need `NODE_OPTIONS=--max-old-space-size=2048 npm test -- --maxWorkers=1` to avoid oversubscribing the executor. The hosted unit gate likewise limits worker count and Node heap. This changes scheduling and memory budgeting only, not the test set, assertions or timeouts. Browser configuration retains two workers; `PLAYWRIGHT_CHROMIUM_EXECUTABLE` can select an installed compatible binary.

`EXOSNAP_NATIVE_SOURCE=/path/to/read-only/exosnap npm run verify:references` additionally checks the native checkout's exact HEAD and every inventoried file's bytes/hash. Without that optional path, CI verifies the committed inventory and released source/assets/scenario contracts.

The PR workflow checks out the exact head, attaches the review build and full browser evidence, and skips deployment for pull requests. `test-results/review-evidence.json` identifies 21 selected review PNGs by source commit/tree, dimensions, bytes and SHA-256, including the actual proposed-Target export. Inspect the images; automated success is not human visual acceptance.

## Remaining boundaries

All eleven native screens remain partial and all 145 component visual qualification statuses remain unchanged. No native Windows/Qt execution, real UAC, actual installation, filesystem project save, real-media recovery, elevated companion or kernel-trace collection was performed. Multi-track preview uses synthetic media; track ordering has keyboard/menu controls and native pointer dragging remains outside this implementation. Full native close guards, hardware-dependent warnings and the complete transient-state matrix remain separate work.

These limitations do not prevent reviewing and editing the implemented deterministic workflows. Keep native implementation/visual acceptance separate from browser qualification; advancing Current requires an explicit future baseline decision.
