# Continuation — ExoSnap Design

Updated 2026-11-29. Read README.md, docs/architecture.md, docs/authoring-format.md and docs/coverage.md before implementation.

## Repository and publication

- Repository: https://github.com/Exoridus/exosnap-design ; target branch `main`.
- Latest complete no-retry verification recorded in this file: `e90c8dc08d8013588d490a106f48ce77749892b1`, exact tree `715c38376d3aa9ca824c96f03c46b580fd7db560`. Its hosted fixture and actual public origin each passed 55/55 browser cases without a retry. Both `main` and `work/design-studio` subsequently reached documentation checkpoint `9ee7668f54a00a771a3cf32f955f0b323bbd3502`, tree `0a5e73d43e47714e5a6fd294dc4326d078382fd4`; its separate result and the scale-acknowledgement follow-up are below. Application runtime source remains the reviewed `675c7f7897915d965b9a831ae27cd7bd8dfcd85c`. Inspect current branch heads, their Actions run and `build-info.json` for the latest publication; recorded historical results are not reassigned to later commits.
- Earlier protected development checkpoint: `629cb320116099a2bee299f070061ca790f91eb0`, tree `62d3e4243fa6d4ceb49fb2002fc1530d0050bdae`. It preserved the initial controls/ledger work while public `main` remained on release four; the reviewed release adds the recorded fixes and evidence.
- Earlier remote checkpoints: initial implementation `ce06689d29e5bebed93ba4f704a03277b96cc215`, first release `f94632c1275e6cc16cdc9ab40e9e7c299a2aa48b`, second development checkpoint `246f9926c711d65099f331b509fffa8261183d18`.
- Deployment target: https://exoridus.github.io/exosnap-design/ ; standalone `/studio/`.
- [Release-two Actions run 46231409032](https://github.com/Exoridus/exosnap-design/actions/runs/46231409032) qualified, deployed and independently verified the actual GitHub Pages origin successfully. The public job checked the exact clean source revision, then passed all 29 Chromium cases, including persistence and JSON import/export.
- [Release-three Actions run 46234051041](https://github.com/Exoridus/exosnap-design/actions/runs/46234051041) also completed all three jobs successfully: 118 unit/component tests, 5,831 reference checks, both production builds, 34 hosted Chromium cases, official deployment, clean public revision verification and all 34 cases against GitHub Pages. See `docs/evidence/public-release-569a21d.json` for exact job and artifact provenance.
- The first public release was also manually operated for navigation, themes/language, Record/Pause, design changes, named save/reload/restore and return to Preview. A later cloud-browser connection timed out; it does not supersede the successful production-origin automated verification.
- Native baseline: `69a17774178de752f59305330ba05a3a8ec08a8a`, ExoSnap 0.11.0. Native production source was untouched.

## Implemented

- Exact React/TypeScript/Vite/Storybook dependencies, lockfile, official Pages workflow.
- Source-backed semantic tokens, Dark/Light, four accents, DE/EN, original licensed fonts and glyphs. Runtime branding now uses original SVG mark/wordmark outlines with native optical profiles, state colors and 250 ms animation frames.
- Foundation catalogs, shared controls, state matrices, source-based patterns and QML mapping. Seventeen additional typed component Playgrounds expose actual Storybook Controls and Actions alongside the existing overview stories.
- Application shell, Recorder, timeline Editor, Settings, Diagnostics, Logs, About and setup/updater/overlay simulations.
- Recorder source selection, start/pause/resume/stop/countdown/review, live device toggles, errors/recovery. Recorder state and timing now live in the shell and survive surface navigation.
- Editor playback/seek/zoom, selection, pointer move/trim, linked split/delete, track operations, inspector, splitter, undo/redo and export/cancel simulation. Editor state/history and Settings values/audio tracks now also survive surface navigation; export/playback clocks are owned by the shell.
- Logical desktop dimensions, minima, fit in both axes and zoom; auxiliary dimensions; normalized serialized URL globals.
- Authoring: stable IDs/source metadata, selection/hover/measurements, properties, token overrides, layout-aware resize/reorder/nudge, snapping/guides, undo/redo and bounded composition operations.
- Typed component props apply to the real shared child: Button tone/size/disabled/label, Card title/subtitle and supported form-control presentation. Values, checked state, event handlers and refs remain application-owned. Versioned imports validate component-specific allowlists; compatible legacy records remain readable.
- Explicit component style targets now apply control padding, background, typography and dimensions to the real shared control. External layout stays on its stable layer frame; old v1 frame-style records retain their meaning. The inspector exposes the target and CSS handoff emits the corresponding authored selectors.
- Region selection supports drawing in either direction, bounded movement, four corner handles, physical/logical dimension separation, keyboard move/resize, native minimums, Apply/Enter/Escape and recording lock.
- Editor source replacement is a reviewed transaction scoped by stable source identity. It validates fixture duration/identity/audio decisions, preserves clip placement and edits, supports explicit content-change adoption, and participates in undo/redo. It does not inspect real local media.
- IndexedDB drafts/named saves, validated/versioned JSON, reproducible links and source handoff. Official Storybook manager/preview addon integration.
- Independent Design Lab drafts and composition workshop. Native side-by-side/overlay/blend comparison retains live simulation state while toggling modes.
- Inventories: 1,496 captures, 614 compositions, 171 registered scenarios and 145 QML sources. Fourteen unchanged reviewed PNGs are public; excluded evidence is metadata-only.

## Completed release verification

- First-release hosted CI: TypeScript, ESLint, Prettier, 48 unit/component tests across six files, 5,795 reference assertions, production Storybook (73 stories / four docs entries), standalone build and all 16 Chromium browser tests passed. Official Pages deployment succeeded.
- Local Firefox used an existing cached browser with its matching Playwright 1.63 runtime. Application 9/9 and authoring/manager 2/2 passed. The final compact track action popup was clipped in Firefox despite Chromium CI passing; this follow-up uses a viewport-aware portal and rechecks the narrow case. Do not describe the first-release Firefox narrow check as passing.
- Screenshot `docs/evidence/public-editor-f94632c.jpg` is from the public first release, not a mockup or local build. The manual cloud-browser JSON download attempt timed out. Public export/import was subsequently verified by the canonical Chromium workflow in release two.
- Chromium CDN download is blocked in this execution environment; the system launcher lacks a browser binary. CI uses supported Playwright 1.65 Chromium on GitHub Actions. No local Chromium result is claimed.
- The scenario ledger explicitly distinguishes supported local presets from native reference-only families. Unsupported native names are not silently passed to a default reducer. See its current counts in docs/coverage.md.
- Browser renders were inspected. There is no blanket pixel-perfect or human acceptance claim.

Release two passed **84/84 unit/component tests**, **5,811 reference assertions**, TypeScript/ESLint/Prettier and both builds. All **29 Chromium tests passed against the hosted fixture** (33.4 s) and **29/29 passed against the real Pages deployment** (29.3 s). Six default-rule axe scans cover Recorder/Settings/Editor in both appearances with zero reported violations; incomplete/manual reviews remain documented. This is a bounded audit, not general WCAG or screen-reader acceptance.

The Firefox keyboard-menu regression is fixed and covered: initial focus waits for a visible positioned popup, and subsequent repositioning preserves the selected item. Local Firefox also qualified application/session retention, junction editing, the narrow popup, typed props and complete design JSON round trips using the matching cached runner.

## Release-three qualification

Region selection, source replacement, typed Playgrounds, original branding and component style targets passed the integrated TypeScript/ESLint/Prettier gates, **118/118 unit/component tests across 14 files**, **5,831 reference checks** and both production builds. The index contains **95 stories and nine docs entries**. Local Firefox qualified **28 distinct browser workflows** across application (10), Editor (8), Inspector (4), Region (2), component keyboard/form interactions (3) and Controls synchronization (1). All 17 new Playgrounds also mounted without page errors. Four concurrently launched local suites caused target crashes and one cold-mount timeout; the affected cases passed in isolation without changing runtime code or timeouts. Two new tests needed corrected locators for actual Storybook/inspector inputs.

The canonical **34/34 Chromium cases passed on the CI fixture in 58.9 s** and **34/34 passed on the real public origin in 49.5 s**, including the six unchanged default-rule axe audits. The public job first verified the exact clean source revision. Selected actual-public screenshots are retained as `public-recorder-dark-569a21d.png` and `public-region-light-569a21d.png` with an archive digest matching GitHub.

Earlier candidate captures identify their base `c4289864c35af5881640236d6601c80e10571157`, dirty-source status and source/asset hashes; those historical manifests remain unchanged. Region and relink evidence reports document their bounded native differences. The light-theme timeline's hardcoded clip palette was observed as a visual defect in this release.

## Release-four qualification

The fourth published checkpoint adds the source-backed NotificationBell/Hub, retained local notification state, SourceConfidence, native compact titlebar/navigation behavior and the corrected timeline palette. Original wordmark geometry is retained; at German recording widths 860 and 1000 px the compact layout frees 88 px before tabs lose room. Native 46 × 40 window controls remain visible. Derived appearance roles, including paused, are emitted centrally.

The combined runtime and subsequent routing metadata passed TypeScript/ESLint/Prettier, **151/151 unit/component cases across 20 files**, **5,849 reference checks** and both production builds. The built index has 103 stories and 11 docs entries. SourceConfidence, both notification components and all affected native rows remain visually unqualified.

Twelve distinct focused Firefox cases passed across this follow-up: source confidence (2), notification history/actions (3), navigation/compact branding (2), clip palette (1) and Inspector (4). The Inspector suite passed 4/4 in 36.4 seconds, including its full 15-step workflow and export/reset/import equivalence. Notification's initial long-history test assumed one oversized wheel event could traverse the list; Firefox normalized that input to 331 px. A bounded sequence of real wheel events reached the measured end, retained all 120 entries and passed restoration/Tab traversal, with no runtime or timeout change. Exact candidate manifests and reviewed images are in docs/evidence.

The notification ledger now maps two existing native hub families to distinct shell presets. Counts are 51 local presets, 53 supported native families, 166 reference-only families and 44 linked preset IDs. The older auxiliary story is explicitly labelled Notice samples. Component mapping: 13 implemented, 12 composed, 92 partial and 28 not implemented.

[Actions run 46237617083](https://github.com/Exoridus/exosnap-design/actions/runs/46237617083) completed all three jobs successfully. It qualified 151 unit/component cases, 5,849 reference checks, both builds and **42/42 Chromium workflows** before official deployment. The public job verified the exact clean revision `3596068f4a62a06f941479adac32ff77b0ff8a67`, then passed **42/42 cases against GitHub Pages in 58.6 seconds**.

## Release-five qualification

The fifth release implements a reusable diagnostic LedgerCard, retained synthetic current/stopped sessions, committed NumberField drafts and source-backed Checkbox/Slider drawing and presentation states. The Inspector token allowlist now matches the six derived appearance roles already emitted by the theme, with a red-to-green portable-document contract test. Counts are 108 built stories / 12 docs entries, 53 local presets, 53 native families linked to presets and 166 reference-only families. Component mapping is 15 implemented / 12 composed / 91 partial / 27 not implemented; every native visual-qualification flag remains unchanged.

The final combined run passed **203/203 unit/component cases across 27 files**, TypeScript, ESLint, Prettier, **5,868 reference checks** and both production builds. The first typecheck caught a Storybook fixture callback type mismatch, now corrected. Browser checks found a duplicate NumberField Settings label and a generic disabled-opacity cascade; both were corrected without weakening assertions. Accepted input height now expands its containing control and stacked steppers; a real style-prop case measured 64/32 px and restored the native 36/18 px default.

All five selection browser workflows passed, including geometry, both themes/all accents, keyboard and pointer changes, disabled precedence and actual-versus-forced presentation. One focus test required actual Tab/Shift+Tab entry instead of assuming a Space press after a pointer click changed Firefox's focus-visible modality; no runtime or timeout adjustment was made. Both Ledger browser cases passed on their first run, covering retained history, Logs, Editor seeking, assisted Settings navigation and a scaled narrow layout.

Independent review found a P1 ownership bug: selection-changing pointer-down could rebind or unmount a focused NumberField before blur, applying its draft to another clip or losing it. Eleven added real-Editor regressions first produced nine failures and two passing invalid-draft guards. The Editor now completes the original transaction before SELECT/CLEAR, reads the committed document for gesture geometry, and uses target-specific child keys. The independent reviewer passed 28 focused cases and rechecked the original reproductions. The final production-build Firefox run passed **15/15 canonical cases in 1.4 minutes**: all nine existing Editor workflows, three NumberField workflows, two ownership/gesture workflows and one actual height-override workflow.

Candidate evidence remains tied to its actual dirty-source build and file/bundle hashes. Earlier manifests and images were preserved; later fixes have separate follow-up evidence. Actual-public screenshots from release four remain in `docs/evidence/public-release-3596068.json`.

The canonical Playwright 1.65.1 / Node 24 runner collects **55 Chromium cases across 15 files**. Its collection check caught a missing JSON import attribute in the new selection specification; the explicit attribute fixes Node loading without changing any assertion or runtime code. The older Firefox compatibility evidence retains its actual tested source hashes.

[Actions run 46242007795](https://github.com/Exoridus/exosnap-design/actions/runs/46242007795) completed qualification, official deployment and public verification successfully. Hosted qualification passed **203/203 unit/component cases**, **5,868 reference checks**, both builds and **55/55 Chromium cases in 1.0 minute**. The public job verified the exact clean revision `675c7f7897915d965b9a831ae27cd7bd8dfcd85c`; **54 cases passed immediately and one Slider keyboard case passed on retry**, in 1.2 minutes overall. This is not recorded as a 55-case first-pass success. The original public artifact's SHA-256 and selected unchanged Ledger, NumberField and Inspector PNGs are retained in `docs/evidence/public-release-675c7f7.json`.

The [Slider synchronization follow-up](docs/evidence/selection-keyboard-sync-2026-11-29.md) requires both the native input value and the canonical Storybook-rendered output to acknowledge Home/End before sending the next key. It adds four assertions, retains all existing assertions/timeouts and changes no runtime source. The focused existing-build Firefox case passed. Its fresh public result is recorded separately below; the earlier retry history is unchanged.

## Final synchronized public verification

[Actions run 46243372265](https://github.com/Exoridus/exosnap-design/actions/runs/46243372265) completed all three jobs successfully for `e90c8dc08d8013588d490a106f48ce77749892b1`. Qualification again passed TypeScript/ESLint/Prettier, **203/203 unit/component cases across 27 files**, **5,868 reference checks**, both production builds and **55/55 Chromium cases without retry** in 1.5 minutes. Official Pages deployment succeeded. Its independent public job verified the exact clean revision, then passed **55/55 Chromium cases without retry** in 1.3 minutes, including the complete authoring, persistence, JSON round-trip and application workflows.

The downloaded public artifact passed its GitHub SHA-256 and ZIP-integrity checks. Its embedded report records 55 expected, zero unexpected, zero flaky and zero skipped tests. [public-release-e90c8dc.json](docs/evidence/public-release-e90c8dc.json) retains job IDs, the archive digest and all 23 screenshot hashes/dimensions. A new unchanged Inspector capture is retained; Ledger and NumberField captures are byte-identical to their already-retained release-five PNGs and are linked without duplicating them. Native visual-qualification flags remain unchanged. The source of the earlier test race and the original failed/retried evidence remain documented separately.

The documentation-only `9ee7668` checkpoint completed all three jobs in [run 46244020542](https://github.com/Exoridus/exosnap-design/actions/runs/46244020542). Its hosted fixture had **54 first-pass cases plus one Notification geometry case passing on retry** (1.1 minutes). The public job verified exact clean `9ee7668f54a00a771a3cf32f955f0b323bbd3502`, then passed **55/55 cases without retry** (1.5 minutes). The transient fixture sample read a 380 px hub immediately after requesting 50% scale, before the native wrapper applied its 0.5 transform; the expected displayed width was 190 px. Unit/reference/build gates remained green.

The [scale synchronization follow-up](docs/evidence/notification-scale-sync-2026-11-29.md) observes the applied logical dimensions and actual wrapper transform before the existing geometry assertions. The same immediate-measurement pattern in the Ledger test receives the same acknowledgement; Ledger had no observed failure. Both focused Firefox cases passed once, serially, in 28.4 seconds; the combined TypeScript/ESLint/Prettier check and canonical 55-case collection passed. Runtime source, existing geometry assertions, timeouts and retries remain unchanged. This checkpoint's hosted/public outcome is available in the Actions run attached to its branch head. The earlier no-retry and retried results above remain distinct.

## Partial / remaining

- 614 compositions are source inventory, not 614 implemented state machines. Expand named cases only when native behavior is represented.
- Crossfade/hard-cut junction controls are implemented and browser-qualified; native screenshot equivalence remains unqualified. Source replacement models selected fixture transactions, while real media probing, every native inspector operation and all native failure permutations remain incomplete. All recording/encoding remains simulated.
- All 145 QML entries are mapped, but coverage varies between direct controls, compositions and native-only behavior. See references/component-coverage.json.
- Browser/Qt text, menus, focus, density and native chrome differences remain; synthetic media intentionally differs from some references.
- Public capture selection is limited for privacy/licensing. Original controller redistribution was not established; its demo is synthetic.
- Editing is limited to opted-in semantic layers and supported props/styles. Unrestricted arbitrary React props, cross-container movement and automatic repository/QML writes are not implemented.
- Keyboard-aware semantic controls and Storybook a11y are present. Exhaustive contrast and assistive-technology qualification remains.
- IndexedDB is browser/origin local; export important experiments. No server synchronization.

## Verification commands

```sh
npm ci
npm run check
npm test
npm run verify:references
npm run build
npx playwright install --with-deps chromium
npm run test:browser
npm run test:visual
PLAYWRIGHT_BASE_URL=https://exoridus.github.io/exosnap-design npm run test:browser
```

Browser tests start scripts/serve.mjs unless PLAYWRIGHT_BASE_URL is set. Do not commit generated browser output, caches or temporary alternative runner paths. CI retains browser evidence for 14 days.

## Source locations / next work

1. `src/workflows/Workbench.tsx`, `viewport.ts`, `.storybook/preview.tsx`: independent globals, logical sizing, scale and comparison.
2. `src/inspector/`, `src/addons/`: schema/history, IndexedDB, snapping, semantic metadata and manager channel. Follow docs/authoring-format.md for format changes.
3. `src/mocks/`, `src/windows/`: deterministic behavior and native layouts. Preserve one undo transaction per gesture.
4. `src/components/`, `src/patterns/`, `src/tokens/`: shared implementations; generate variants instead of copying components.
5. `references/`, `docs/`: revision/provenance, mapping, coverage and differences. Never publish unsanitized source archives wholesale.
6. `docs/qml-handoff.md`: package an approved experiment with its scope, native paths, layout/input contract and equivalent capture conditions. Native production changes belong to a separately reviewed implementation task.
7. Preserve the public verification provenance, then expand measured native fidelity and the explicitly uncovered scenario families. Keep main buildable and checkpoint unfinished work remotely. Do not promote reference-only families or visual-qualification flags from routing, compilation or behavior tests alone.

## Recovery preflight

FFX recovered source was safeguarded at https://github.com/Exoridus/ffx-gallery/tree/recovery/2026-11-29-native-gameplay-3914a2a (`ba6bd008e39b84a2f14ae5580b3d56edd5cd662c`), with its exact source tree and original incremental history bundles archived separately. Main was untouched; historical test totals were not rerun.

The seven ExoJS PRs remained Draft. Current evidence matching the four guide heads and local workspace/bundle artifacts were archived separately. Guide required jobs were 72/72 successful at preflight. The previous Playground 111-test report does not describe its newer head; a recovered current local run stopped with 34 pass / 1 fail / exit130. No Draft PR was merged or WebGPU/human visual acceptance claimed.

A bounded final check observed further outside work on PR #1175: head `8e6cd691df5b1bee5dad82e5817caf958e97ca55`, base `55e08c14eed58bc044f47fc139457ca363e992fa`, with [CI run 46232690182](https://github.com/Exoridus/ExoJS/actions/runs/46232690182) in progress. Its observed 20 created jobs comprised 13 successes and seven running jobs. Required-check completeness could not be established because the integration could not read branch protection. This additive report was preserved separately; no outside changes were touched or historical results reassigned to the newer head.

Recovery archives include revision/hash provenance and were preserved outside this public repository. Active process status or inaccessible isolated files cannot be inferred from remote repository state.
