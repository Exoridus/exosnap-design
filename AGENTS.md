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
