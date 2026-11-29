# Browser evidence

## First public release

`public-editor-f94632c.jpg` is an actual cloud Chromium screenshot of the published Storybook application at https://exoridus.github.io/exosnap-design/?path=/story/windows-application--live, navigated to Editor. It was captured on 2026-11-29 after checking the native dark German configuration and leaving Edit mode. Its SHA-256 is `2e834ca9567554d701094900f8ca8bf19664c78917b875300c4f9b9f18f60d28`.

The published source revision was `f94632c1275e6cc16cdc9ab40e9e7c299a2aa48b`; [its CI/deployment run](https://github.com/Exoridus/exosnap-design/actions/runs/46229197637) passed all 16 Chromium workflows. The manual public browser session also exercised Record/Pause, theme/language changes, native navigation, an instance gap edit, a named experiment save, reload/restore and reset. A manual download event timed out; this evidence does not claim a manual public export/import round trip.

Screenshots are visual evidence, not pixel-equivalence or human acceptance. Other evidence manifests identify their own build and source hashes. Automated reports and failure traces are retained as GitHub Actions artifacts for 14 days; representative captures committed here remain with the repository.
