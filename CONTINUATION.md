# Continuation — ExoSnap Design

Updated 2026-11-29. Read README.md, docs/architecture.md, docs/authoring-format.md and docs/coverage.md before implementation.

## Repository and publication

- Repository: https://github.com/Exoridus/exosnap-design ; target branch `main`.
- Verified remote checkpoint: `work/design-studio`, `ce06689d29e5bebed93ba4f704a03277b96cc215` (initial complete implementation snapshot).
- Initial main: `fd5e91257100b4fb8e9e2a1d2292e6e92810f466`.
- Deployment target: https://exoridus.github.io/exosnap-design/ ; standalone `/studio/`.
- This checkpoint adds browser qualification and reference integration. First main deployment and hosted Chromium results are pending. Do not infer successful deployment from a local build.
- Native baseline: `69a17774178de752f59305330ba05a3a8ec08a8a`, ExoSnap 0.11.0. Native production source was untouched.

## Implemented

- Exact React/TypeScript/Vite/Storybook dependencies, lockfile, official Pages workflow.
- Source-backed semantic tokens, Dark/Light, four accents, DE/EN, original licensed fonts, glyphs and brand states.
- Foundation catalogs, shared controls, state matrices, source-based patterns and QML mapping.
- Application shell, Recorder, timeline Editor, Settings, Diagnostics, Logs, About and setup/updater/overlay simulations.
- Recorder source selection, start/pause/resume/stop/countdown/review, live device toggles, errors/recovery. Recorder state and timing now live in the shell and survive surface navigation.
- Editor playback/seek/zoom, selection, pointer move/trim, linked split/delete, track operations, inspector, splitter, undo/redo and export/cancel simulation.
- Logical desktop dimensions, minima, fit in both axes and zoom; auxiliary dimensions; normalized serialized URL globals.
- Authoring: stable IDs/source metadata, selection/hover/measurements, properties, token overrides, layout-aware resize/reorder/nudge, snapping/guides, undo/redo and bounded composition operations.
- IndexedDB drafts/named saves, validated/versioned JSON, reproducible links and source handoff. Official Storybook manager/preview addon integration.
- Independent Design Lab drafts and composition workshop. Native side-by-side/overlay/blend comparison retains live simulation state while toggling modes.
- Inventories: 1,496 captures, 614 compositions, 171 registered scenarios and 145 QML sources. Fourteen unchanged reviewed PNGs are public; excluded evidence is metadata-only.

## Verification for this checkpoint

- Fresh combined TypeScript, ESLint and Prettier gates passed. All 48 unit/component tests passed across six files. Reference verification passed 5,795 assertions. Production Storybook (73 stories / four docs entries) and standalone builds completed successfully.
- Locally cached Firefox with a matching Playwright 1.63 runtime executed the repository assertions: complete authoring roundtrip + manager channel (2 passed), Editor pointer/undo/inspector/export flows (4 passed), application navigation/themes/base-path/fonts/captures (5 passed). One diagnostics assertion matched a hidden simulation control; it was corrected to scope the visible notice.
- Reference, viewport and controlled Recorder changes are included in the combined build. Expanded application/authoring and final narrow Editor browser assertions are being rerun; hosted Chromium remains a separate gate.
- Chromium CDN download is blocked in this execution environment; the system launcher lacks a browser binary. CI uses supported Playwright 1.65 Chromium on GitHub Actions. No local Chromium result is claimed.
- The scenario ledger identifies 44 supported local presets, 47 native families with an explicit preset, and 172 reference-only families. Unsupported native names are not silently passed to a default reducer.
- Browser renders were inspected. There is no blanket pixel-perfect or human acceptance claim.

## Partial / remaining

- 614 compositions are source inventory, not 614 implemented state machines. Expand named cases only when native behavior is represented.
- Full native crossfade/transition dialogs, detailed relinking and every inspector operation remain incomplete. All recording/encoding remains simulated.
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
6. Finish first main CI/deploy, verify the public site separately, then expand measured native fidelity and scenario behavior. Keep main buildable and checkpoint unfinished work remotely.

## Recovery preflight

FFX recovered source was safeguarded at https://github.com/Exoridus/ffx-gallery/tree/recovery/2026-11-29-native-gameplay-3914a2a (`ba6bd008e39b84a2f14ae5580b3d56edd5cd662c`), with its exact source tree and original incremental history bundles archived separately. Main was untouched; historical test totals were not rerun.

The seven ExoJS PRs remained Draft. Current evidence matching the four guide heads and local workspace/bundle artifacts were archived separately. Guide required jobs were 72/72 successful at preflight. The previous Playground 111-test report does not describe its newer head; a recovered current local run stopped with 34 pass / 1 fail / exit130. No Draft PR was merged or WebGPU/human visual acceptance claimed.

Recovery archives include revision/hash provenance and were preserved outside this public repository. Active process status or inaccessible isolated files cannot be inferred from remote repository state.
