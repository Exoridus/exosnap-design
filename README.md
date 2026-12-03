# ExoSnap Design

The interactive product reference, reusable React library and lightweight design workspace for **ExoSnap**.

**[Storybook](https://exoridus.github.io/exosnap-design/)** · **[Standalone studio](https://exoridus.github.io/exosnap-design/studio/)**

Current follows released **ExoSnap v0.11.0**, commit **`cee33654a26bb10e3ad020e62f75e2c4756d337b`**. Native recording, media processing, hardware probes, installation and updates are deterministic browser simulations. The native C++/QML application is independent and is not modified by this repository.

The supplied native screenshot suite was captured at the earlier `69a17774178de752f59305330ba05a3a8ec08a8a` revision. [Product baseline](references/product-baseline.json) records that distinction and the released-source reconciliation. A source mapping or passing interaction test does not establish native visual equivalence. [Coverage](docs/coverage.md) lists implementation scope and remaining gaps.

## v0.12 development Targets

The merged Studio consolidation is the starting point for **26 proposed development Targets**. Open **Targets** in the standalone Studio and choose a workflow or a named state. These proposals reuse the existing product components, Lab, persistence and export paths. Opening one in Lab preserves previous temporary work as a named experiment; saving creates an independent local Target.

| Workflow              | Reviewable behavior                                                                                                               |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Setup and updates     | Current-user/all-users scope, runtime prerequisite, protected user data, cancellation, declined permission and external ownership |
| Projects and recovery | Save/open transactions, failed writes, disk conflicts, retained interrupted-edit recovery and missing-media relinking             |
| Multi-track editor    | Linked video/audio editing, track movement and removal, locked/muted/solo tracks and coherent undo                                |
| Recording recovery    | Finish, request cancellation, retain failed/cancelled recordings, retry, confirm deletion and request resume                      |
| Optional diagnostics  | Administrator policy, companion lifecycle, unavailable/waiting/measured evidence, navigation retention and shutdown               |

Development contracts are pinned to native `next` **`6eeebec5f805cac09e342285cc8f029ba61b2c6c`** in [the source inventory](references/development-v012.json). Some contracts predate v0.12; the Targets complete their browser representation rather than claiming every behavior was newly introduced. Each document keeps the accepted v0.11 baseline and carries a separate validated `development` reference. Built-in proposals cannot be deleted or approved; a saved local copy uses the existing review workflow. No proposal advances Current.

[Review the built candidate](docs/preview-review.md) in [Draft PR #4](https://github.com/Exoridus/exosnap-design/pull/4), with [actual v0.12 browser captures and a portable Target export](docs/evidence/v012-product-targets-2026-12-02/README.md). The [consolidation record](docs/studio-consolidation-2026-12-01.md) and [original evidence](docs/evidence/studio-qualification-2026-12-01/README.md) remain unchanged. Each hosted run qualifies its exact source head; native Windows execution and maintainer visual acceptance remain separate.

The [independent review corrections](docs/v012-review-corrections-2026-12-03.md) repair command icon sizing, accessible names and notice semantics, Fit-dependent installer height, and agreement between the saved canvas, exported PNG and live TSX replay. The Draft PR links the latest exact-head qualification and review artifacts; older images retain their original capture identity.

## Inspect and experiment

1. Open **Current** and choose a product surface and scenario in the single studio toolbar. Operate the simulation normally. The **View** menu contains theme, accent, locale, logical window size, zoom and reference comparison.
2. Choose **Open in Lab** to experiment with that composition. Select a canvas layer or named layer-tree item. Edit supported text, component properties, semantic variants, tokens and CSS presentation. Padding, gap, sizing, alignment, wrapping, flex/grid layout, sibling order and eligible resize handles remain layout-aware.
3. Add shared components to registered containers, duplicate branches or move added components between compatible containers. Use Undo/Redo, Reset or Discard freely. Current's underlying component defaults are unchanged.
4. **Save experiment** keeps an optional named local copy. **Save as Target** creates an independent proposed snapshot. Record approval for a selected snapshot through its Target menu; subsequent Lab edits and repeated saves preserve the earlier Target. Temporary Lab work is locally autosaved with interrupted-save recovery.
5. Use **Export** to download a portable JSON design document, a PNG of the visible application/selected component, or a readable repository-native TSX replay. The same menu contains import, sharing and a Target bundle with the exact JSON, TSX, screenshot and compact native handoff. Copy PNG uses a download fallback when the clipboard is unavailable.

The [Current / Lab / Targets guide](docs/current-lab-targets.md) explains restoration, migration and limits. The [Studio qualification report](docs/evidence/studio-qualification-2026-12-01/README.md) records the verified journeys, before/after screenshots, export example and remaining acceptance items. No account, database, server or repository credential is required. Local browser storage belongs to its browser and origin; use JSON to transfer a design elsewhere.

Application scenes are deterministic reproduction starting points. Portable designs preserve the chosen scene, appearance, dimensions, source mappings and authored modifications; they do not serialize arbitrary live media projects, elapsed recording time or every transient menu. Exported TSX imports this repository's actual shared components and `DesignReplay`; it is not arbitrary React source reconstruction.

## Product reference

- **Recorder:** display/window/region selection; source picker; source confidence; idle, countdown, preparing, recording, paused, finalizing, failed and review states; native transport controls; audio toggles; webcam/controller scene manipulation; controller options; review playback and seeking.
- **Editor:** media/source tabs, multi-stream insertion, project snapshots and recovery prompts, linked clip selection, move/trim/split, snapping, ripple operations, track controls, animation keys, gain envelopes, crossfade controls, playback/mixing fixtures and export configuration/progress/retry/cancel outcomes.
- **Settings:** standard and Expert sections, native defaults and capability-dependent options, audio routing with reusable track/source panels, hotkey capture, validated preset import/export, active-recording settings and next-recording edits, webcam, overlay, output, advanced and update controls.
- **Diagnostics and Logs:** readiness, recording runtime, hardware/resources, in-depth inspections, reference rows, self-test fixtures, retained session evidence, filtered logs and synthetic support export. **About** exposes source-backed build metadata and copyable details.
- **Windows and overlays:** native Setup and Updater branches; region selection; source picker; recording HUD, countdown and quick controls; crash/notes/recovery cards; notifications and shell tray examples.

Foundation tokens, fonts and glyphs are shared across all surfaces. Reusable product controls have typed contracts and component stories; Storybook Controls/Actions expose meaningful properties and events. Specialized modules compose the same library rather than duplicating it per appearance or scenario.

The [scenario support ledger](references/scenario-support.json) links native families to explicit initializers. Unsupported historical families remain reference-only. The native `RecordingClipPanel` is unavailable in released v0.11.0 and is not presented as an enabled product feature. Controller artwork remains a labelled synthetic representation pending redistribution review.

## Run locally

Use **Node.js 24** and the committed lockfile.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 6006
```

| Command                                                                                           | Purpose                                                               |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `npm run dev`                                                                                     | Storybook development server                                          |
| `npm run build`                                                                                   | Storybook and standalone studio in `storybook-static/`                |
| `npm run check`                                                                                   | Strict TypeScript, ESLint and Prettier gates                          |
| `npm test`                                                                                        | State-model, component, persistence and export tests                  |
| `npm run verify:references`                                                                       | Source, asset, scenario and provenance integrity                      |
| `npm run test:browser`                                                                            | Production-browser workflows and accessibility checks                 |
| `npm run test:visual`                                                                             | Representative browser captures                                       |
| `node scripts/compare-native.mjs --native native.png --browser browser.png --out comparison.json` | Same-size actual-capture measurements; no automatic parity acceptance |

Before browser tests, run `npm run build` and `npx playwright install --with-deps chromium`. Tests start the production fixture server on port 6007. `PLAYWRIGHT_CHROMIUM_EXECUTABLE` selects an available compatible browser; `PLAYWRIGHT_BASE_URL` points the same suite at a deployed site. Main windows use the native 860 × 700 minimum; auxiliary windows have their own bounds. Fit and percentage scale change presentation only, not logical layout dimensions.

## Build a change with an agent

Read [AGENTS.md](AGENTS.md), then use these locations:

| Task                                                   | Location                                                                                                        |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Find or extend a reusable control                      | `src/components/`, public exports in `src/components/index.tsx`                                                 |
| Find native authority and implementation scope         | `references/component-coverage.json` and `references/source-manifest.json`                                      |
| Change application behavior or a deterministic fixture | `src/mocks/` and the corresponding `src/windows/` module                                                        |
| Register a reproducible product scene                  | `src/workflows/ScenarioComposition.tsx`, `src/reference/scenarioSupport.ts`, `references/scenario-support.json` |
| Work on settings, diagnostics or auxiliary windows     | `src/windows/settings/`, `src/windows/diagnostics/`, `src/windows/auxiliary/`                                   |
| Add a composition or permanent target                  | `src/experiments/`, `src/targets/`                                                                              |
| Extend bounded authoring or export                     | `src/inspector/`; use existing semantic IDs and validated document schema                                       |
| Find native screenshot evidence                        | `references/native-screenshot-index.json`, `references/public-samples.json` and the Reference workspace         |

Hand a native coding agent a target JSON, exported TSX, screenshot or committed target and say: **“Implement this design in ExoSnap and update the design reference.”** Source mappings and reproduction settings travel with the document. The agent translates the intended behavior into existing QML/C++ boundaries. Update Current and its explicit baseline only after the native implementation and equivalent captures are verified. Saving a Target does not update Current.

Further references: [Architecture](docs/architecture.md), [native mapping](docs/native-mapping.md), [authoring schema](docs/authoring-format.md), [native handoff](docs/qml-handoff.md), [continuation](CONTINUATION.md).

## Evidence and publication

The catalog contains **145 QML items, 614 reference compositions, 219 scenario families, 171 registered native application scenarios and 1,496 native screenshot records**. These are evidence counts, not completion claims. Current implementation and verification counts live in [coverage.md](docs/coverage.md).

Only **14 individually reviewed native PNGs** are public. Other screenshot records are sanitized metadata. Native screenshots are comparison evidence, never substitutes for interactive React surfaces. The Reference workspace supports live side-by-side/overlay/difference views and local reference-image selection. Match dimensions, scale, theme, accent, locale, state and fixture content before comparing. Exact Windows rendering remains a separate qualification step.

Pull requests qualify their actual head commit and attach a downloadable Storybook/Studio review build without deploying the default site. Maintainer visual acceptance and native acceptance remain separate gates. The existing GitHub Pages workflow gates publication on checks, unit tests, reference integrity, production builds and Chromium workflows. After deployment it verifies the exact clean commit in `build-info.json` and repeats the browser suite against the public site.

Code and source-derived assets use **GPL-3.0-only**. Original Hanken Grotesk and IBM Plex Mono licenses are preserved. [Source notices](docs/source-notices.md) explain original glyphs, reviewed captures, synthetic preview media and excluded assets. Original input archives, private machine data and unreviewed controller artwork are not published.
