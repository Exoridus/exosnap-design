# Continuation — ExoSnap Design

Updated 2026-11-29. Read README.md, docs/architecture.md, docs/authoring-format.md and docs/coverage.md before implementation.

## Repository and publication

- Repository: https://github.com/Exoridus/exosnap-design ; target branch `main`.
- Verified first release on both `main` and `work/design-studio`: `f94632c1275e6cc16cdc9ab40e9e7c299a2aa48b`, tree `14f69d615e5293ca45064420e9435bc2efd61716`. Earlier implementation checkpoint: `ce06689d29e5bebed93ba4f704a03277b96cc215`.
- Follow-up implementation safeguarded remotely at `work/design-studio`: `246f9926c711d65099f331b509fffa8261183d18`, exact tree `779b07c60657aca9794ffea5bca308deb74c6ad9`. The next release adds the separately verified Firefox menu focus correction and reproducible accessibility/keyboard browser gates.
- Deployment target: https://exoridus.github.io/exosnap-design/ ; standalone `/studio/`.
- First release is public. [Actions run 46229197637](https://github.com/Exoridus/exosnap-design/actions/runs/46229197637) qualified and deployed successfully. The public site was opened and operated separately: application navigation, themes/language, Record/Pause, design gap changes, named experiment save/reload/restore, reset and return to Preview.
- This follow-up adds actual component-prop editing, persistent application session state and timeline junctions. Its new `verify-public` job checks the deployed revision manifest and runs the canonical browser suite on the real Pages origin after deployment. Check the latest workflow result before treating these additional public checks as passed.
- Native baseline: `69a17774178de752f59305330ba05a3a8ec08a8a`, ExoSnap 0.11.0. Native production source was untouched.

## Implemented

- Exact React/TypeScript/Vite/Storybook dependencies, lockfile, official Pages workflow.
- Source-backed semantic tokens, Dark/Light, four accents, DE/EN, original licensed fonts, glyphs and brand states.
- Foundation catalogs, shared controls, state matrices, source-based patterns and QML mapping.
- Application shell, Recorder, timeline Editor, Settings, Diagnostics, Logs, About and setup/updater/overlay simulations.
- Recorder source selection, start/pause/resume/stop/countdown/review, live device toggles, errors/recovery. Recorder state and timing now live in the shell and survive surface navigation.
- Editor playback/seek/zoom, selection, pointer move/trim, linked split/delete, track operations, inspector, splitter, undo/redo and export/cancel simulation. Editor state/history and Settings values/audio tracks now also survive surface navigation; export/playback clocks are owned by the shell.
- Logical desktop dimensions, minima, fit in both axes and zoom; auxiliary dimensions; normalized serialized URL globals.
- Authoring: stable IDs/source metadata, selection/hover/measurements, properties, token overrides, layout-aware resize/reorder/nudge, snapping/guides, undo/redo and bounded composition operations.
- Typed component props apply to the real shared child: Button tone/size/disabled/label, Card title/subtitle and supported form-control presentation. Values, checked state, event handlers and refs remain application-owned. Versioned imports validate component-specific allowlists; compatible legacy records remain readable.
- IndexedDB drafts/named saves, validated/versioned JSON, reproducible links and source handoff. Official Storybook manager/preview addon integration.
- Independent Design Lab drafts and composition workshop. Native side-by-side/overlay/blend comparison retains live simulation state while toggling modes.
- Inventories: 1,496 captures, 614 compositions, 171 registered scenarios and 145 QML sources. Fourteen unchanged reviewed PNGs are public; excluded evidence is metadata-only.

## Completed release verification

- First-release hosted CI: TypeScript, ESLint, Prettier, 48 unit/component tests across six files, 5,795 reference assertions, production Storybook (73 stories / four docs entries), standalone build and all 16 Chromium browser tests passed. Official Pages deployment succeeded.
- Local Firefox used an existing cached browser with its matching Playwright 1.63 runtime. Application 9/9 and authoring/manager 2/2 passed. The final compact track action popup was clipped in Firefox despite Chromium CI passing; this follow-up uses a viewport-aware portal and rechecks the narrow case. Do not describe the first-release Firefox narrow check as passing.
- Screenshot `docs/evidence/public-editor-f94632c.jpg` is from the public first release, not a mockup or local build. JSON download capture through the manual cloud-browser tool timed out; no manual public export/import success is inferred from it. Automated local/hosted-fixture round trips passed; the new public job will separately exercise that workflow.
- Chromium CDN download is blocked in this execution environment; the system launcher lacks a browser binary. CI uses supported Playwright 1.65 Chromium on GitHub Actions. No local Chromium result is claimed.
- The scenario ledger identifies 44 supported local presets, 47 native families with an explicit preset, and 172 reference-only families. Unsupported native names are not silently passed to a default reducer.
- Browser renders were inspected. There is no blanket pixel-perfect or human acceptance claim.

## Follow-up qualification in progress

The follow-up adds typed authoring props, Settings/session retention, Editor crossfade and hard-cut junctions, popup accessibility and independent production-origin tests. Final combined TypeScript/ESLint/Prettier gates, 83 unit/component tests across ten files, 5,811 reference assertions and both production builds passed. All 20 canonical browser workflows passed locally with the matching Firefox runner: application 10/10 (39.8s), Editor 7/7 (45.8s), Inspector 3/3 (45.2s). These include the former narrow popup failure, real junction edits and undo, export advancement while another page is open, standalone assets, typed props and complete design JSON round trips. Later focused refinements add required accessible-label validation, conditional menu relationships, the Settings page heading and native popup centering. The final six-case axe scan reports zero violations for Recorder/Settings/Editor in both appearances; incomplete/manual reviews remain documented. Hosted Chromium and the new production-origin job must still qualify the release commit.

The Firefox keyboard menu focus issue is fixed: initial focus waits for the visible positioned popup, and subsequent repositioning retains the chosen item. A visibility-aware DOM regression reproduced the original failure. The full unit suite is now **84/84**. All **nine new browser cases passed in 28.6s**: six default-rule axe scans and three keyboard/form workflows. Together with the prior twenty workflows, the canonical suite now contains **29 browser tests**. The amended native popup-center test also passed separately. Current TypeScript/lint/format and both builds pass; hosted qualification and production-origin checks remain pending for this release.

## Partial / remaining

- 614 compositions are source inventory, not 614 implemented state machines. Expand named cases only when native behavior is represented.
- Crossfade/hard-cut junction controls are implemented and locally browser-qualified; native screenshot equivalence remains unqualified. Detailed relinking, every native inspector operation and all native failure permutations remain incomplete. All recording/encoding remains simulated.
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
6. Finish follow-up browser qualification, publish the buildable tree and verify the new public-origin job. Then expand measured native fidelity and scenario behavior. Keep main buildable and checkpoint unfinished work remotely.

## Recovery preflight

FFX recovered source was safeguarded at https://github.com/Exoridus/ffx-gallery/tree/recovery/2026-11-29-native-gameplay-3914a2a (`ba6bd008e39b84a2f14ae5580b3d56edd5cd662c`), with its exact source tree and original incremental history bundles archived separately. Main was untouched; historical test totals were not rerun.

The seven ExoJS PRs remained Draft. Current evidence matching the four guide heads and local workspace/bundle artifacts were archived separately. Guide required jobs were 72/72 successful at preflight. The previous Playground 111-test report does not describe its newer head; a recovered current local run stopped with 34 pass / 1 fail / exit130. No Draft PR was merged or WebGPU/human visual acceptance claimed.

Recovery archives include revision/hash provenance and were preserved outside this public repository. Active process status or inaccessible isolated files cannot be inferred from remote repository state.
