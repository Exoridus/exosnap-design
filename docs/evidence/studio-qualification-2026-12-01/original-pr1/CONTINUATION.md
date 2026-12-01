# Continuation — ExoSnap Design

## 2026-12-01 qualification branch — review before publication

Work starts at `7249023849b053b51e8525f30b520d1ffcd8bfd0` on `main` and is isolated on `work/studio-qualification-20261201`. The accepted source remains `cee33654a26bb10e3ad020e62f75e2c4756d337b`; historical captures remain `69a17774178de752f59305330ba05a3a8ec08a8a`. No native repository change or default-site deployment is part of this branch.

The single contextual header and quiet Current preview are retained. Lab gains collapsible panels, a one-panel constrained layout, contextual Experiment access, source disclosure, keyboard-safe menus, a focused import dialog with local errors, and gesture cancellation. Selection follows fit, panel and zoom changes. Pointer/keyboard editing cannot operate product controls.

Saved v1 work and its storage keys remain compatible. Unsupported/unreadable drafts are protected until explicit recovery; named collections refuse destructive capacity eviction. Runtime navigation does not dirty the document. Lab remains independent from Target previews. New Targets are proposed, uniquely named snapshots; explicit approval cannot change Current. JSON/TSX replay saved context rather than a later live simulation.

PNG export corrects border-box dimensions, logical offsets and scrolled SVG/text. The actual generated product/Workshop/custom TSX is semantically checked against project imports; product/Workshop replay operates original handlers. Native handoff exports pin source, review status, settings and changes, with explicit unmapped additions and separate companion files.

Source-backed corrections cover Recorder overlay commit/cancel, keyboard preset submission and empty/long Logs scenes. Local coverage is now 215 presets, 176 mapped families and 43 reference-only families; all 11 screens remain partial and native visual qualification remains zero. Routed audio projection and view-local Recorder scene configuration remain documented gaps.

See the [qualification report and actual evidence](docs/evidence/studio-qualification-2026-12-01/README.md), [native reconciliation](docs/evidence/studio-qualification-2026-12-01/native-coverage.md), and [review build instructions](docs/preview-review.md). The pull-request workflow uploads a review artifact and cannot deploy the default site. Final candidate identity and automated results are attached to the Draft PR.

The sections below describe the preceding published checkpoint; their test totals and coverage counts are historical.

Session checkpoint: 2026-11-29. Target repository `Exoridus/exosnap-design`, branch `main`. Read README, this file, architecture and coverage before continuing.

## Studio chrome follow-up — 2026-11-30

The maintainer rejected the stacked toolbar layout. The shared StudioEditor now owns one contextual toolbar; Workbench supplies product navigation and a compact View disclosure. Current has no authoring controls or migration notices, Lab exposes the editing mode and history, and Targets replaces product navigation with its saved-target selector. View and Export disclosures preserve their existing actions, with import presented as a compact floating panel. The stage no longer repeats workspace/baseline captions. Browser test helpers exercise the visible disclosure controls, and a new regression covers the quiet Current toolbar, Escape dismissal and narrow layout. Qualification and public deployment are gated by the existing Pages workflow; no new native visual acceptance is claimed.

## Authority and protected history

- Current native source: released ExoSnap v0.11.0, **`cee33654a26bb10e3ad020e62f75e2c4756d337b`**. The native repository was read only and remains at that clean commit.
- Native screenshots: historical **`69a17774178de752f59305330ba05a3a8ec08a8a`**. Their original hashes/provenance were preserved. `references/product-baseline.json` records the 173-file source comparison and the three changed source files.
- Design starting point: `618c8ab31e21d0a6263dd0ea1c1f7f12465387fc`.
- Published development checkpoints: `b2b6d235c9e7fcd1753114dc8d872f0aa6da7b15` (released baseline/provenance), `f4aea0dd5efb9355398b43854b765854feec1307` (Editor contracts and scenarios), on `work/released-product-parity`.
- Product/workspace integration checkpoint: **`d9319f7c291bc49bcb42c983e7099f6c928de99c`**, tree `83ec5adbf18c88f72e8167132352703d7e4a8829`, pushed to `work/released-product-parity`. The exact subsequently deployed source revision is obtained from `build-info.json` and the existing Pages workflow; documentation/test follow-ups do not change this runtime implementation.
- Verified public checkpoint: **`5aa8077466cb0bd5ee1bfc0427abfe5d5f3665b0`**, tree `7418cfb607db14844d29472bbafbea50fa055088`, published from `main`. [Workflow run 46317487947](https://github.com/Exoridus/exosnap-design/actions/runs/46317487947) completed qualification, deployment and public verification successfully on its first attempt. `docs/evidence/public-release-5aa8077.json` pins the jobs, counts and artifact identities to that exact revision. This documentation follow-up changes no runtime code; its own publication identity is available from the served manifest and workflow.
- Public entry points: https://exoridus.github.io/exosnap-design/ and https://exoridus.github.io/exosnap-design/studio/.

Historical detailed logs remain under `docs/evidence/` and Git history. This file deliberately records current facts rather than accumulating every earlier implementation narrative.

## Implemented in this session

**Product first.** Recorder now uses source-shaped split/action/source controls, preview chrome, menus, webcam/controller placement controls, picker/review and preparing/finalizing fixtures. The source picker is a shell scrim with native bounds; recording review is interactive playback/seek around a reviewed source-derived fixture. Controller source/options retain opaque identities and stale-target guards; artwork remains synthetic. Region/HUD/countdown/quick controls, crash/notes/recovery, Setup and Updater have reusable implementations and meaningful native branches.

The Editor gained media/source tabs, multi-stream insertion decisions, retained project snapshots and save/recovery guards, animation key controls, gain-envelope and monitored mix actions, explicit crossfades and export failure/retry/cancel states. Existing selection, trim/split/move, number-draft ownership and undo history remain in the shared reducer.

Settings now has reusable audio routing/track/source controls, hotkey capture, native defaults and codec-specific options, validated native presets and portable routing graph import/export. Active-recording configuration remains a snapshot while the next recording can be edited separately. Standard/Expert, output, webcam/chroma, presence, appearance, overlays, developer and update sections use scoped modules. Diagnostics has source-shaped overview/in-depth/resource/self-test/reference sections, retained session evidence, log filtering and synthetic support export. About exposes released identity and actual clipboard/fallback details.

**Workspaces and handoff.** Current has no authored overrides; Lab is locally autosaved and reversible; selected Targets are separate snapshots. Registered product compositions and the Workshop share a resolver. Portable JSON carries baseline, explicit composition/scene, globals and source mappings; legacy baseline migration preserves origin identity. Target restore applies destination bounds and resets runtime explicitly. PNG export uses actual browser DOM/SVG, includes open product menus and excludes studio chrome. TSX exports shared components through a readable `DesignReplay`; its actual emitted source is compiled/rendered in tests. Added Lab nodes can move between compatible containers; existing stateful product parents remain application-owned.

**Maintainability.** Shared controls are publicly exported, specialized product modules are scoped by domain, scenario links are explicit, and agent guidance identifies source/fixture/target boundaries. No new application framework, database, account flow or native compiler was introduced.

## Coverage and visual evidence

- Native catalog: 145 QML items, 614 reference compositions, 219 families, 171 registered native scenarios and 1,496 capture metadata records.
- Actual classification: **36 implemented principal contracts, 11 composed, 92 partial, 6 with no active released counterpart**. All 11 screens remain partial; none is silently declared a complete port.
- Local initialization: **213 presets**, **174/219 families explicitly linked**, **45 reference-only**. Do not promote the remaining families simply because a related control can be opened manually.
- All 145 component rows and all 614 reference compositions remain visually **not-qualified**.
- Root inspected 11 actual window captures across dark/light, DE/EN, 860×700 and 1280×800. Additional focused Editor, Diagnostics, auxiliary and shared-control captures were inspected during implementation. These are representative checks, not a full appearance/state Cartesian product.
- Recorded actual-capture comparison: full Recorder 1280 × 800 dark/DE RGB MAE 2.41/255, with 2.48% of pixels having any channel error >16; Settings format-card region MAE 4.44/255, with 4.95% above that threshold. About pair has deliberately differing build metadata and badge state. Raw metrics are not native-equivalence acceptance. See `docs/evidence/released-parity-2026-11-29.json`.
- Only the existing 14 reviewed native PNGs are public. One reviewed GPL source-derived SVG review fixture was added; no screenshot archive or private machine-bearing capture was published.

## Verification checkpoint

The runtime integration above was built from a clean tree. Its production `build-info.json` identifies both the released source and the historical capture revision separately.

| Gate                                                     | Actual result                                                                                                                        |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Strict TypeScript, ESLint, Prettier                      | Passed locally and in CI                                                                                                             |
| Unit/component suite                                     | 359 passed in 48 files locally and in CI                                                                                             |
| Reference integrity                                      | 7,242 checks passed; 83 assets, 14 original native PNGs, 145 mapped items, 614 compositions, 171 native scenarios, 213 local presets |
| Storybook and standalone production builds               | Passed locally and in CI                                                                                                             |
| CI production browser suite                              | 83/83 passed, two workers, no retry or flaky test; exact checkpoint `5aa8077`                                                        |
| Public GitHub Pages browser suite                        | 83/83 passed, two workers, no retry or flaky test; clean deployed checkpoint `5aa8077` and both baseline identities verified         |
| Current/Lab/Targets restoration and actual generated TSX | Focused unit cases and production browser cases passed; emitted TSX compiled and rendered                                            |
| Direct public browser inspection                         | Studio recording → pause → review → Editor exercised; rendered Editor inspected and Storybook foundations/navigation loaded          |
| Native Windows execution                                 | Not performed                                                                                                                        |

The local two-worker Chromium 158 run had five renderer crashes; its complete single-worker repeat had no renderer crash. An old clip-palette test assumed live selection persisted into Lab; its corrected setup explicitly verifies the documented reset and reselects the clip, retaining every original color assertion. No product assertion or pixel threshold was weakened. The exact committed suite then passed all 83 cases in both CI and against the public site using Chrome for Testing 159.0.8154.6 on Ubuntu 26.04, without retries.

The existing Pages workflow performs qualification, official deployment and a separate verification of the actual public origin. Run 46317487947 completed all three jobs successfully. The direct cloud-browser inspection also exercised the public application, preserving an existing historical Lab draft and its explicit migration prompt. These checks verify the React simulation and authoring workflow; they do not establish native visual equivalence.

## Concrete remaining work and boundaries

1. Native Windows execution and released-build capture qualification remain unavailable here. Compare equivalent released fixtures before marking any component visually qualified.
2. 45 native families remain reference-only: four transient Editor gesture states; selected Recorder/controller/popup/brand/recovery capture states; expanded HUD/toast/close/preset overlays; About copy states; Logs empty/long; full-page Settings captures. The support ledger identifies each exact family.
3. Real recording/encoding/install/device/filesystem work is simulated. Native failure/provider/autofix matrices and real media drawing remain partial. `RecordingClipPanel` is release-disabled; three Updater and two legacy Settings helper components are unused by released windows. Do not invent those as enabled features.
4. Webcam/controller placement is currently view-local; pointer-draft commitment and native geometry nuances remain partial. Popup placement, scrollbars, some report sizes, About metadata alignment and native text rasterization still differ.
5. JSON/TSX reproduce deterministic composition plus design changes, not arbitrary live timeline/media session state. PNG targets same-origin DOM/SVG in Chromium; cross-origin media and OS popups are not captured. Reparenting is intentionally limited to added Lab components and declared compatible containers.
6. Preserve existing practical workflow: prototype in Lab, choose Target, hand its document/source/capture to the native agent, verify native behavior and visuals, then update Current through ordinary Git changes. No mandatory acceptance-document bureaucracy.
