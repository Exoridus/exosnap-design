# Editor clip palette correction

The light Editor previously retained fixed dark clip bodies, titles and near-white waveforms. This focused CSS correction derives ordinary clip colors from the pinned native formula in `EditTimeline.qml`, ExoSnap 0.11.0 revision `69a17774178de752f59305330ba05a3a8ec08a8a`.

The track tint caps HSL saturation at 25%. Dark appearance caps its lightness at 65%; light appearance floors it at 35%. That tint is composited over `surfaceRaised` at 14% for the body, 22% for an ordinary header and 40% for a selected header. Clip names follow `text`; available media icons and waveforms follow `textMuted`, while unavailable media icons use `warning`. Ordinary clip borders use the 1 px `line` token, default corners use 4 px, and a selected clip gains an accent top line without changing border width.

The tint is evaluated at the clip, so inherited Studio accent-token overrides remain live. Theme lightness bounds are defined at each theme-provider boundary. Clip foreground/background design overrides retain normal inline precedence. No JavaScript color-reading loop or additional document state was added.

## Verified behavior

The new workflow in `tests/editor.spec.ts` first confirmed real-browser support for the exact relative HSL expression. It then failed against the previous build's fixed palette, with a maximum difference of 82 RGB channel units from the native-derived expectations. After the CSS change, the same workflow passed in 11.6 seconds, including:

- Dark and light aqua body/header colors, with source-derived text and waveform roles.
- Selected header colors, 1 px borders and 4 px ordinary corners.
- A change to the magenta accent.
- A real Studio edit to the accent token.
- Per-clip foreground and background overrides applied through the Design inspector.

Both Storybook and studio production builds passed. TypeScript, scoped ESLint, formatting and whitespace checks passed for the change. The local browser used a compatible cached Firefox with Playwright 1.63.0; the project retains Playwright 1.65.1. The temporary test copy changed only the runner import, leaving assertions and timeouts intact.

Only this new focused browser workflow was rerun after the CSS correction. The preceding source-relink checkpoint records the eight existing Editor workflows separately.

## Captures

Both 1280 × 800 captures show the same selected linked pair, English locale and aqua accent. The preview footage and waveform shapes remain synthetic.

![Dark Editor with derived clip colors](editor-palette-dark-1280x800-candidate.png)

![Light Editor with derived clip colors](editor-palette-light-1280x800-candidate.png)

The [manifest](editor-palette-2026-11-29.json) records image hashes, source and built-asset hashes, runtime provenance and the before/after test result. This is a working-tree follow-up to `569a21dd546915e3c457485a2317cf87c387452c`; that base revision alone does not identify the rendered candidate. Hashes were recorded before subsequent runtime integration.

This correction covers ordinary clip colors and selected chrome. Synthetic images and waveform generation, existing missing-media hatching and unmodeled donor/disabled/linked-hover states remain approximations. These captures do not establish native pixel equivalence, media-engine equivalence, WebGPU parity or human visual acceptance.
