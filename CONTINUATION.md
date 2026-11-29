# Continuation — ExoSnap Design

Session checkpoint: 2026-11-29 UTC. Target repository `Exoridus/exosnap-design`, branch `main`. Read README, this file, architecture and coverage before continuing.

## Authority and protected history

- Current native source: released ExoSnap v0.11.0, **`cee33654a26bb10e3ad020e62f75e2c4756d337b`**. The native repository was read only and remains at that clean commit.
- Native screenshots: historical **`69a17774178de752f59305330ba05a3a8ec08a8a`**. Their original hashes/provenance were preserved. `references/product-baseline.json` records the 173-file source comparison and the three changed source files.
- Design starting point: `618c8ab31e21d0a6263dd0ea1c1f7f12465387fc`.
- Published development checkpoints: `b2b6d235c9e7fcd1753114dc8d872f0aa6da7b15` (released baseline/provenance), `f4aea0dd5efb9355398b43854b765854feec1307` (Editor contracts and scenarios), on `work/released-product-parity`.
- Final product/workspace integration is being qualified. Do not attribute older passing runs to these later changes. The exact deployed revision is obtained from `build-info.json` and the existing Pages workflow.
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
- Recorded actual-capture comparison: full Recorder1280×800 dark/DE RGB MAE2.41/255,2.48% pixels with any channel error>16; Settings format-card region MAE4.44/255,4.95% above that threshold. About pair has deliberately differing build metadata and badge state. Raw metrics are not native-equivalence acceptance. See `docs/evidence/released-parity-2026-11-29.json`.
- Only the existing 14 reviewed native PNGs are public. One reviewed GPL source-derived SVG review fixture was added; no screenshot archive or private machine-bearing capture was published.

## Verification checkpoint

- Integrated pre-review run: strict TypeScript, ESLint/Prettier, both production builds, 344 unit/component cases in47files passed; reference verifier subsequently reached7,242checks after coverage reconciliation.
- First combined browser run:61/78passed. It exposed two audio-routing accessibility issues, obsolete test labels/flows after native UI corrections, and workspace-restore review gaps. Corrections and focused regressions are present; a final complete production run is still required before promoting this integration to main.
- Focused latest Settings source/frame suite:16/16passed. Authoring restore/actual TSX reconstruction review suite:14/14passed at its checkpoint.
- The source verification excludes no product/test files. Scratch review harnesses are ignored by lint/format alongside ordinary generated artifacts.
- Final-gate and deployment results must replace this pending checkpoint after actual completion; the Pages workflow must verify a clean exact source commit and both baseline identities, then run the public browser suite.

## Concrete remaining work and boundaries

1. Native Windows execution and released-build capture qualification remain unavailable here. Compare equivalent released fixtures before marking any component visually qualified.
   2.45native families remain reference-only: four transient Editor gesture states; selected Recorder/controller/popup/brand/recovery capture states; expanded HUD/toast/close/preset overlays; About copy states; Logs empty/long; full-page Settings captures. The support ledger identifies each exact family.
2. Real recording/encoding/install/device/filesystem work is simulated. Native failure/provider/autofix matrices and real media drawing remain partial. `RecordingClipPanel` is release-disabled; three Updater and two legacy Settings helper components are unused by released windows. Do not invent those as enabled features.
3. Webcam/controller placement is currently view-local; pointer-draft commitment and native geometry nuances remain partial. Popup placement, scrollbars, some report sizes, About metadata alignment and native text rasterization still differ.
4. JSON/TSX reproduce deterministic composition plus design changes, not arbitrary live timeline/media session state. PNG targets same-origin DOM/SVG in Chromium; cross-origin media and OS popups are not captured. Reparenting is intentionally limited to added Lab components and declared compatible containers.
5. Preserve existing practical workflow: prototype in Lab, choose Target, hand its document/source/capture to the native agent, verify native behavior and visuals, then update Current through ordinary Git changes. No mandatory acceptance-document bureaucracy.
