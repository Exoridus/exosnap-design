# Review the v0.12 Target build

Download **exosnap-design-review-pr-N** (where N is the Draft PR number) from the qualification run for its exact head and extract it. The archive contains the built Storybook and standalone Studio, the existing static server, these instructions and committed evidence. A pull-request run does not publish to the default GitHub Pages site.

With Node.js installed, run this from the extracted folder:

```sh
node scripts/serve.mjs
```

Open <http://127.0.0.1:6007/> for Storybook or <http://127.0.0.1:6007/studio/> for Studio. The built preview needs no package installation. The server binds to this computer only.

Match the exact pull-request head to `storybook-static/build-info.json`. Current remains released v0.11.0 at `cee33654a26bb10e3ad020e62f75e2c4756d337b`. Historical native captures remain at `69a17774178de752f59305330ba05a3a8ec08a8a`. Development Targets separately identify inspected native `next` at `6eeebec5f805cac09e342285cc8f029ba61b2c6c`. Some inspected contracts predate v0.12.

## Review the product workflows

Open **Targets** and choose a workflow or select one of the 26 named development states. Each bundled document is a proposal. Preview controls operate the same product components used by Current and exported TSX.

1. **Setup and updates:** run current-user installation, inspect the runtime prerequisite in dark/English and light/German, request cancellation, and complete protected finishing. Compare all-users installation and elevated uninstall. Check declined approval, scope conflict and external owner Details. Only updater permission decline offers the verified-package retry path.
2. **Projects and recovery:** save an edit, change it and reopen the saved project. Try the failed-save and changed-on-disk states. Cancel an Open or Save As dialog before confirming, and verify the current edits remain. Recover an interrupted edit, observe that it remains untitled, and explicitly save before the checkpoint disappears. Relink a missing source using the reviewed candidate; rejected candidates retain their reasons beside Apply.
3. **Multi-track editor:** move and trim linked material, scroll the timeline to audio rows, change track controls and exercise typed track reordering/removal. Completed edits should undo coherently. Monitoring solo and collapsed display state are not project-file data.
4. **Recording recovery:** Finish a candidate, Cancel and wait for its worker to settle. The cancelled row remains available. Failed finalization retains its error and original candidate through retry. Deletion requires confirmation; Continue reports a simulated resume request.
5. **Optional diagnostics:** compare off, declined, missing, failed, waiting and measured states. Use the existing In-depth switch for off/on retry. Visit Settings and return; collection retains its session. Set the administrator policy to Without administrator rights and observe the stop. Returning policy to Ask does not start collection by itself. Closing the simulated application ends optional collection.

These are deterministic browser workflows. They do not execute installation, UAC, filesystem transactions, recovery of real media, elevated collection or kernel traces.

## Review authoring and portable output

Create a Lab experiment from Current, then open a bundled Target in Lab. The earlier work must remain available under saved experiments. Change the development scene and use Undo/Redo. Save as Target, continue editing, reload and verify that the saved proposal retains its independent snapshot. Built-in proposals cannot be deleted or approved; saved local copies use the existing named approval workflow. No local approval advances Current.

Use the layer tree with arrows, Home/End and parent/child navigation. At narrow widths, Enter/Space opens the inspector and places focus inside it. Edit negative fractional numbers without losing their draft sign. Compare desktop, constrained and phone host widths; the native application canvas retains its logical bounds and Fit scale.

Export the selected Target bundle. It contains `design.json`, `Design.tsx`, `screenshot.png` and `HANDOFF.md`. Confirm the chosen scene, appearance, dimensions and both source identities. Handoff links distinguish inventoried development files from released component sources. TSX imports repository components and assets; it is not standalone QML code.

For the runtime-prerequisite proposal, compare the saved 480 × 360 canvas across all four exports. Open a copy in Lab, set a custom canvas such as 640 × 420, save it as a new Target and repeat at desktop and phone host widths. On a narrow host, **View → Panels → Layers** exposes **Save as Target**. Native auto-sizing must not replace the authored canvas in the bundle or in exported `DesignReplay`; live product actions still operate inside the replay.

Inspect Setup's Manage commands: the leading glyph is 16 px and the trailing arrow is 12 px at 100% preview scale. The full title and supporting text form the accessible command name. Compare prerequisite layout at Fit, 50% and 100%; presentation scale must not change its logical content height. The [review correction record](v012-review-corrections-2026-12-03.md) identifies the original failures and their regression cases.

Malformed imports must leave current work intact. Unknown development commits/scenes are rejected. Unsupported stored draft/recovery bytes remain downloadable. Source-free restored designs acquire mappings from their own scene after registration. Browser storage belongs to its origin; use JSON to move designs between origins.

## Inspect qualification evidence

The **browser-evidence** artifact retains the complete browser report, screenshots, downloaded Target bundle, accessibility results and failure traces when applicable. `test-results/review-evidence.json` records selected images with source commit/tree, dimensions, bytes and SHA-256. Workflow logs include the same PNGs in labelled base64 chunks for independent inspection when artifact extraction is unavailable.

Selected images include the original Current/Lab/Target regression views, v0.12 desktop/phone catalogs, narrow keyboard authoring, Setup prerequisites, Diagnostics lifecycle, project recovery/relink/multi-track views, recording failure and the actual PNG from the proposed Target ZIP. Any synthetic approval in older test fixtures exercises storage behavior only. It is not maintainer acceptance.

Committed images retain their own source revision and capture conditions. Historical evidence under `docs/evidence/studio-qualification-2026-12-01/` remains unchanged. Automated browser qualification and source inspection do not establish native Windows/Qt pixel parity or human visual acceptance. Keep the PR Draft for maintainer review; this work neither merges it nor publishes a release.
