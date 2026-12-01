# Review the Draft consolidation build

Download **exosnap-design-review-pr-3** from the qualification run for the exact Draft head and extract it. The review archive contains the built Storybook and standalone Studio, the existing static server, these instructions and the repository's historical evidence. It does not publish to the default GitHub Pages site.

With Node.js installed, run this from the extracted folder:

```sh
node scripts/serve.mjs
```

Open <http://127.0.0.1:6007/> for Storybook or <http://127.0.0.1:6007/studio/> for Studio. The built preview needs no package installation. The server binds to this computer only.

The workflow checks out the exact pull-request head. Match its commit with `storybook-static/build-info.json` before reviewing. Accepted released native source `cee33654a26bb10e3ad020e62f75e2c4756d337b` and historical native capture revision `69a17774178de752f59305330ba05a3a8ec08a8a` remain distinct. A green build establishes automated checks; maintainer visual acceptance remains a separate gate.

## Current review evidence

The **browser-evidence** artifact retains the full browser report, failure traces where applicable and screenshots from the actual checked-out source. `test-results/review-evidence.json` records each selected review image's source commit/tree, output path, dimensions, byte count and SHA-256. The workflow logs contain the same images in labeled base64 chunks so they can be independently inspected when artifact extraction is unavailable.

The selected images show Current's quiet header, Lab's inspector, selection after move/resize and undo/redo at 50% and 100%, an independent proposed Target, and the actual PNG extracted from a synthetic approved-Target export. Synthetic local approval exercises the application contract; it is not maintainer acceptance. If a browser run fails, any available images are labeled with that failed result and missing captures are listed. Historical images under `docs/evidence/studio-qualification-2026-12-01/` retain their original provenance and do not qualify the current head.

## Maintainer review

Compare Current, an edited Lab, the Editor and a constrained-width layout with matching scene, theme, locale, logical dimensions, zoom and scroll. Browser evidence does not establish native Windows/Qt pixel parity.

Try a label and spacing edit, independent panel collapse, a cancelled and committed drag, undo/redo, and a reload. Runtime preview activity must leave the saved authored document unchanged. A source-free import should acquire native source mappings once for its initial context.

Create a proposed Target, continue editing Lab, and verify that the Target retains its snapshot. Recording approval requires an explicit local maintainer name. Approval never advances Current, merges a pull request or deploys a site.

Exercise recoverable failures: malformed import keeps the draft intact; closing the import removes its error; unsupported saved bytes remain protected while working separately. Retry reads the saved draft without discarding it. Download the original before explicitly replacing it, and verify that failed writes retain protection.

The Export menu provides PNG, JSON and repository-native TSX. Target options provide the ZIP bundle and native handoff; the bundle contains `design.json`, `Design.tsx`, `screenshot.png` and `HANDOFF.md`. The handoff includes reproduction context, declared source mappings, changes and review criteria. TSX uses repository components and assets; it is not a standalone QML conversion.

Browser work belongs to its origin. Use JSON export/import to move an experiment between this preview and another origin. Keep the consolidation Draft until the complete behavior/evidence reconciliation and maintainer acceptance; the original two PRs remain open until preservation is proved.
