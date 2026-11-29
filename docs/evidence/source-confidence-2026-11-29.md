# Source-confidence readout candidate — 29 November 2026

The reusable SourceConfidence readout and its live Recorder binding passed **seven unit behavior cases and two canonical Firefox browser workflows**. The browser run completed in 10.7 seconds against the combined production build; the source tree was held stable during that run.

The native authority is [SourceConfidence.qml at 69a17774178de752f59305330ba05a3a8ec08a8a](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/SourceConfidence.qml). Its supplied source hash is recorded in the [machine-readable manifest](source-confidence-2026-11-29.json), together with the component/test hashes, 61 built JavaScript/CSS hashes and candidate image hashes. The build manifest digest is `bed31c64845f48608421074494a3a6869e67a3a6a7809003a41741c548bdecef`.

## Checked behavior

- Both appearances use 20 × 24 px cells, 18 px original glyph masks and an 8 px gap.
- Exclusion is a separate 20 × 1 px dim slash rotated −45°. Error/warning tones retain their native precedence while the slash keeps its dim color.
- The readout exposes descriptive text and browser hover titles without source-toggle buttons or extra Tab stops.
- Real Recorder transport changes update the header. Clicking a header readout does not change inclusion.
- The global mock audio failure warns included audio cells and explicitly leaves the affected input unspecified. It does not identify a device as unavailable or treat encoder/output failures as source telemetry.
- Story args exercise an excluded webcam with an error tone; integration checks use English and German descriptions.

The [indicator capture](source-confidence-indicator-light-candidate.png) shows the controlled error/exclusion case and fixed state groups. The [Recorder capture](source-confidence-recorder-light-de-candidate.png) shows the integrated light/German degraded-audio fixture. Both were visually inspected for rendered glyphs and clipping. Each image is a 1600 × 1100 browser viewport; the application window in the Recorder image is logically 1280 × 800.

## Acceptance boundary

This is a working-tree browser candidate, not a native screenshot or an accepted pixel comparison. Browser `title` tooltips differ from Qt tooltip timing and appearance. CSS mask rasterization and device-scale rendering remain unqualified, and the mock does not expose the native engine's per-device confidence model. Every native visual-qualification field remains unchanged.
