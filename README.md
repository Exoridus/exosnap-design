# ExoSnap Design

An interactive product design system and visual authoring studio for **ExoSnap**, built with React, TypeScript, Vite and Storybook.

**Public workspace:** [exoridus.github.io/exosnap-design](https://exoridus.github.io/exosnap-design/) · [Standalone studio](https://exoridus.github.io/exosnap-design/studio/)

The baseline is **ExoSnap 0.11.0**, native revision `69a17774178de752f59305330ba05a3a8ec08a8a`. This independent design implementation does not change the C++/Qt Quick application or add React to its dependencies. Recording, media and device behavior here is simulated.

## Use the workspace

- **Foundations:** native semantic colors, both themes, four accents, licensed fonts, spacing, motion, icons, branding and source mapping.
- **Components and Patterns:** shared interactive controls, state matrices, native diagnostic patterns and composition examples. The Fields, Selection, Feedback, Compositions and Media families provide 17 individually configurable Playgrounds with Storybook Controls and Actions. Source-backed LedgerCard, notification and source-confidence stories expose additional typed contracts.
- **Windows:** Recorder, Editor, Settings, Diagnostics, Logs and About in the application shell. Source confidence and retained notifications share that session. Auxiliary stories cover setup, updater, region, HUD, countdown, notice samples, recovery and a synthetic controller.
- **Workflows:** record/pause/resume/review, edit/export, reviewed source replacement, missing audio and recovery scenarios. Region stories support drawing, moving, corner resizing, physical-pixel minimums and native keyboard rules. Synthetic Diagnostics ledger sessions retain warning history and connect occurrence times, filtered logs and assisted Audio-settings navigation.
- **Design Lab:** independent experiments using the same components, plus a composition workshop with editable text and responsive containers.
- **Reference:** search scenario and screenshot metadata, inspect reviewed native captures and compare the current React composition.

Storybook globals and the studio toolbar independently configure **theme, accent and language**. Window dimensions change the actual simulated desktop layout. **Fit / 50% / 75% / 100% / 125%** change only presentation scale. Main windows use the native 860 × 700 minimum; auxiliary windows start at their own dimensions.

### Visual authoring

1. Open a window or Design Lab story and choose **Edit design**.
2. Select a named layer on the canvas or layer tree. Inspect its source path, parent and measured dimensions.
3. Change spacing, sizing, flex/grid layout, alignment, colors, typography, visibility or editable text. Token references are supported. Opted-in components also expose real typed props, such as Button tone/size/disabled, Select labels and Card titles; changing them preserves existing application handlers and controlled values. **Style target** distinguishes the actual control surface from its layout frame; older experiments retain their original frame behavior.
4. Resize with handles; use grid/edge/center guides, keyboard nudging and layer reordering. Add, duplicate, swap or remove supported experiment components in compatible containers.
5. Undo/redo, then save a named experiment. IndexedDB autosaves a separate draft for each story.
6. Export versioned JSON and a human-readable/CSS handoff, or copy a reproducible design link. Reset and reimport to reproduce the design.
7. Return to **Preview** for normal application interaction.

The **ExoSnap Inspector** addon also selects layers and edits preview state through Storybook's official manager/preview channel. Authoring uses explicit semantic IDs; it does not turn every DOM node into an unrestricted object. Static hosting saves locally and exports changes; it does not write GitHub files or embed credentials. Browser storage is specific to the browser and origin. Export important experiments before moving computers or clearing storage.

## Run locally

Use **Node.js 24** and npm. Exact dependency versions and `package-lock.json` are committed.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 6006
```

| Command                                   | Purpose                                                     |
| ----------------------------------------- | ----------------------------------------------------------- |
| `npm run dev` / `npm run storybook`       | Storybook development server                                |
| `npm run build`                           | Storybook and standalone `/studio/` in `storybook-static/`  |
| `npm run build:studio`                    | Standalone Vite entry only                                  |
| `npm run typecheck`                       | Strict TypeScript check                                     |
| `npm run lint`                            | ESLint                                                      |
| `npm run format` / `npm run format:check` | Prettier write / check                                      |
| `npm run check`                           | Typecheck, lint and formatting gate                         |
| `npm test`                                | Unit/component tests: reducers, authoring, schema, geometry |
| `npm run test:browser`                    | Playwright application/editor/authoring workflows           |
| `npm run test:visual`                     | Representative dark/light recorder/editor captures          |
| `npm run verify:references`               | Asset hashes, mappings, dimensions and notices              |

Before browser tests run `npm run build` and `npx playwright install --with-deps chromium`. Tests start a production fixture server on port 6007. Set `PLAYWRIGHT_BASE_URL` to test a deployed origin; `PLAYWRIGHT_CHROMIUM_EXECUTABLE` selects a compatible externally supplied browser. The development wrapper contains a narrow fallback for an unavailable `os.networkInterfaces()` syscall and does not relax host validation.

## Architecture and handoff

- [Architecture](docs/architecture.md): shared components, simulation boundaries and Storybook integration.
- [Authoring format](docs/authoring-format.md): validated `exosnap.design-experiment` JSON, source summaries and persistence.
- [Native mapping](docs/native-mapping.md): version-aligned QML correspondence and CSS/Qt differences.
- [QML handoff](docs/qml-handoff.md): approved experiment package, layout translation, input ownership and equivalent native capture review.
- [Notifications](docs/notifications.md): source-backed bell/history rules, accessible actions, retained local state and simulation boundaries.
- [Number fields](docs/number-field.md): draft/commit behavior, bounded steppers, accessibility and one-transaction Editor undo.
- [Diagnostic ledger](docs/ledger-card.md): source-backed evidence cards, retained sessions and bounded action routing.
- [Coverage](docs/coverage.md), [input inventory](docs/input-inventory.md), and `references/`: implementation and provenance manifests.
- [Continuation](CONTINUATION.md): actual verification, publication state and remaining work. [AGENTS.md](AGENTS.md): coding-agent contract.

The source inventory contains **614 reference compositions**, **171 registered application scenarios**, **145 QML source components**, and metadata for **1,496 native screenshots**. These counts do **not** mean every native state has an implemented or visually accepted React equivalent. Repetitive appearance/locale combinations use globals; supported behaviors use shared state models. Gaps remain explicit in coverage documents.

## Reference comparison

Side-by-side, opacity overlay and browser blend-mode difference views compare the actual live React composition. Fourteen unchanged, reviewed native PNGs are public; machine-bearing captures and unverified third-party media are excluded. Another local image can be loaded for the current browser session. Match scenario, theme, accent, language and dimensions before judging fidelity. Blend-mode difference is a visual aid, not a numeric test or a pixel-perfect claim.

## Publication and licensing

`.github/workflows/pages.yml` runs install, formatting, lint, type checks, unit tests, reference verification, production build and Chromium workflows before official GitHub Pages deployment. A separate post-deployment job verifies `build-info.json` matches the release commit and repeats the browser workflows against the real public URL, including storage/export/import. No database, permanent backend, paid service or Figma access is required.

Code and source-derived assets use **GPL-3.0-only**. Font licenses and notices are preserved in `LICENSES/`, `public/assets/licenses/` and [source notices](docs/source-notices.md). Preview imagery is synthetic. Original archives, private logs, caches and duplicate Figma documents are not published.
