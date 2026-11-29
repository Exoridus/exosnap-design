# ExoSnap Design agent contract

- Read README.md, CONTINUATION.md and docs/architecture.md before substantial edits.
- Product authority: pinned QML source → native captures → source-backed definitions → original assets → supplementary Figma exports.
- Baseline: released ExoSnap 0.11.0 / cee33654a26bb10e3ad020e62f75e2c4756d337b. Historical captures remain 69a17774178de752f59305330ba05a3a8ec08a8a; see references/product-baseline.json. Never silently mix with next.
- Keep native production repositories untouched. This is an independent React design product.
- One implementation per component. Theme, accent, locale, viewport and scenario are orthogonal configuration.
- Every editable instance needs a stable semantic ID and explicit source metadata. Never persist DOM indices.
- Keep simulation state separate from design overrides. Browser persistence must validate versioned imports.
- Preserve NumberField's draft/commit lifecycle and one Editor undo transaction per completed edit. An unchanged focused field must not overwrite a newer canonical value. Diagnostic/notification history lives in the shell, independently of visual drafts.
- No secrets, personal logs, machine paths, unlicensed media, original input archives or Figma document dumps in public commits.
- Use native product visual identity, Hanken Grotesk/IBM Plex Mono, original QML glyphs. Preserve licensing notices.
- Test meaningful state machines, schema/undo invariants and complete browser workflows; do not claim visual acceptance from compilation.
- Do not merge unrelated Draft PRs. No force pushes. Preserve coherent checkpoints remotely.
- Run npm run check, npm test, npm run build and relevant npm run test:browser before claiming qualification.
- Update coverage and continuation documents with actual results and explicit limits.

## Find and change the right layer

Use `src/components/index.tsx` for reusable controls, `src/tokens` for semantic values and `src/mocks` for deterministic application contracts. Product compositions are in `src/windows`; Settings, Diagnostics and auxiliary windows have small domain subdirectories. `src/workflows/ScenarioComposition.tsx` is the shared surface resolver for Studio and exported targets. Stories must use these implementations rather than private copies.

Search `references/component-coverage.json` by native filename to find its actual counterpart and remaining scope. Source hashes belong to the released baseline; historical capture hashes belong to their recorded revision. Add explicit scene initializers to `references/scenario-support.json` only after the corresponding fixture can actually render. Do not promote coverage because a source path or generic wrapper exists.

Current is a baseline document with no authored overrides. Lab and Targets apply separately validated documents through the same component library. Add temporary compositions under `src/experiments`; committed future targets belong under `src/targets`. Preserve a target's source baseline, source paths, scene, appearance and logical dimensions. Target acceptance never automatically changes Current. Native implementation plus behavior and capture review precedes a baseline update.

Use stable semantic `Editable` IDs, typed component props and explicit compatible containers. Keep stateful product nodes under their application-owned parent; added Lab nodes may be reparented. Do not store callbacks, DOM paths, recording clocks or arbitrary media sessions in design documents. PNG captures actual rendered DOM; TSX exports registered components plus readable configuration.

Before publishing run `npm run check`, `npm test`, `npm run verify:references`, `npm run build` and `npm run test:browser`. Inspect representative actual browser captures and report remaining differences. Run the existing public deployment verification after Pages publishes. `build-info.json` must identify the deployed clean commit and released native baseline.
