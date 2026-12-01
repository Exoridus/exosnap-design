# Review the Draft PR build

Download **exosnap-design-review** from the Draft PR's qualification workflow and extract it. The artifact includes the built Storybook, standalone Studio, a small static server and comparison screenshots. It does not publish to the default GitHub Pages site.

With Node.js installed, run this from the extracted folder:

```sh
node scripts/serve.mjs
```

Open <http://127.0.0.1:6007/> for Storybook or <http://127.0.0.1:6007/studio/> for Studio. No package installation is needed for the built preview. The server binds to this computer only.

`storybook-static/build-info.json` identifies the compiled source commit, whether the source tree was dirty, the accepted native release and the historical capture revision separately. GitHub's pull-request build can identify its generated merge commit; the PR head is recorded in its review evidence.

## Visual acceptance

Compare Current, an edited Lab, the Editor and the constrained-width layout with the before/after images under `docs/evidence/studio-qualification-2026-12-01/`. Keep product scene, theme, locale, dimensions, zoom and scroll position equal. Browser screenshots demonstrate the reference implementation; they do not establish native Windows pixel parity.

Try a small label and spacing edit, collapse and restore the panels, undo a drag, reload the experiment, create a proposed Target and then continue editing Lab. The Target should retain its original snapshot. Its approval state is an explicit local review choice and never advances Current automatically.

Use the Export menu for a JSON document, PNG, repository-native TSX replay and native handoff. The handoff lists its companion files; download the desired companions separately. TSX uses the source repository's components and assets and is not a standalone QML conversion.

Browser work belongs to its origin. Use the JSON export to carry an experiment between this preview and another origin; existing work on the published site remains separate.
