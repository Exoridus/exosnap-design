# Export qualification fixtures

These are actual files produced by focused export tests on 2026-12-01. The handoff's approved status belongs to a synthetic test fixture; it is not a maintainer approval or native implementation acceptance.

## PNG output

`capture-qualification.spec.ts` executes the actual `capturePNG` module in Chromium and downloads its encoded files. The fixtures isolate the export engine from the separate Studio browser journeys.

- `offscreen-content-box.png` preserves all four borders of a 212 × 80 logical-pixel selection outside its clipped parent and excludes authoring overlays.
- `scrolled-svg.png` and `scrolled-text.png` preserve the visible content of directly scrolled SVG and text nodes.
- `embedded-original-fonts.png` is the exported image; `rendered-original-fonts.png` is the equivalent actual browser screenshot. Both use the repository's original Hanken Grotesk, IBM Plex Mono and speaker glyph. The recorded comparison has 2,294 text-ink pixels in each image, zero differing binary ink pixels, and 65 glyph pixels in each image.

All six browser cases passed locally in Chromium 158.0.8127.0. The comparison qualifies these fixtures' browser exports, not native Qt rendering or the entire product appearance matrix.

### CI font-reference rasterization correction

The first qualification CI run, `46605593147`, passed 105 of 106 browser cases. Both attempts of the original-font comparison failed at 497 differing binary-ink pixels out of a 2,562-pixel union (19.4%) in Chrome Headless Shell 159.0.8154.6. Inspection of the actual files established that the CI exported PNG was byte-identical to the existing local export and pixel-identical to the existing local reference. Only the CI reference screenshot differed: it used colored LCD/subpixel edges, while the Canvas export used grayscale coverage.

`ci-font-rasterization/ci-rendered-original-fonts.png` retains the actual failing reference. `ci-font-rasterization/comparison.json` records CI provenance, image hashes, pixel counts and RGB-coverage measurements. The existing `embedded-original-fonts.png` also represents the byte-identical CI export; it is not duplicated. Across the text region, the CI reference contains 2,296 partial-coverage pixels whose RGB values deviate by more than eight levels from a common grayscale alpha. The exported and local reference images contain zero such pixels.

The correction appends `--disable-lcd-text` to the inherited browser launch options for this font comparison fixture only, giving its reference screenshot the grayscale coverage used by Canvas PNGs. Production capture code, font files, glyphs, geometry checks, readiness checks and the **8% mismatch limit remain unchanged**. Comparison JSON is now attached before assertions so a future failure retains its measurements.

The normalized fixture passed locally in Chromium 158 with zero differing binary-ink pixels. A separate diagnostic that removed only embedded font-face rules produced 2,966 mismatches out of 3,581 union pixels (82.8%), demonstrating that the same threshold still detects missing fonts. The diagnostic did not alter production source. Exact Chromium 159 verification belongs to the follow-up CI run; the first failed CI is retained as evidence.

### Sticky scrolling regression

`sticky-before/` preserves the failing downloaded PNGs, live reference screenshots and comparison JSON recorded before the sticky fix. The Editor-shaped horizontal fixture lost 7,008 of 31,680 pixels when scrolled 120 pixels; the vertical fixture lost 4,320 of 18,000 pixels when scrolled 50 pixels. Unscrolled images already matched. Translating scrolled content moved sticky descendants away from their live pinned positions.

`sticky-after/` contains the resulting PNGs, live screenshots and per-pose comparison JSON from the passing run. Capture now freezes the rendered sticky position while retaining the element's layout space, using a temporary invisible clone in a shadow root so measurement does not change the app's elements or styles.

| Fixture                                               | Qualified positions                                                    | Exact RGBA comparison                 |
| ----------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------- |
| Nested horizontal corner and track headers, 240 × 132 | Before pinning, pinned, and clamped at the containing track's end      | 0 differing pixels in each of 3 poses |
| Same horizontal fixture at 50% presentation scale     | Pinned; exported at logical size against the unscaled pinned reference | 0 differing pixels                    |
| Nested vertical section header, 180 × 100             | Before pinning, pinned, and clamped at the containing section's end    | 0 differing pixels in each of 3 poses |

All 180,720 compared pixels matched across the seven poses. These small fixtures qualify ordinary axis-aligned sticky layouts and presentation scaling; rotated or 3D-transformed sticky ancestors are not covered. The original font/glyph, offscreen selection, direct SVG and direct text cases remained passing in the same six-case run.

## Generated TSX

`generated-product.tsx`, `generated-workshop.tsx` and `generated-custom.tsx` were emitted by `tsxSuggestions` and semantically compiled using `typescript.createProgram`, the repository's actual `tsconfig.json` and real source/dependency resolution. `semantic-compilation.json` records zero diagnostics and the exact source SHA-256 values.

The product and Workshop documents are shared with the existing rendered-replay cases. `generated-replay.tsx` is byte-identical to `generated-product.tsx`; `replay-verification.json` records its matching hash and the live Record/Pause, authored label/style, logical-size and ambient-scene isolation assertions. The Workshop replay also operates its original progress handler. These modules belong in `src/targets/` of this repository, with the original dependencies, styles, fonts and assets.

`native-handoff.md` demonstrates saved review status, exact reproduction settings, authored changes, explicit unmapped additions, pinned native source links and separately downloaded companion files. It does not create PNGs or implement native code.

The focused unit run passed 14 cases across `authoring-portability.test.tsx` and `native-handoff.test.ts`. Full repository and production-workflow qualification is recorded by the parent Studio qualification evidence.

## Actual Studio example

The final browser capture also uses the visible Studio controls to create the proposed **Recorder Start** Target. It changes the RecordButton label to “Aufnahme starten” and its component padding to `12px 20px`, while retaining the accepted native baseline, German locale, dark theme, aqua accent and logical 1280 × 800 viewport.

- [Recorder-Start.json](Recorder-Start.json) is the complete editable v1 document with stable component IDs, source mappings and explicit proposed status.
- [Recorder-Start.tsx](Recorder-Start.tsx) is the actual browser-downloaded repository-native replay. The semantic and rendered-module qualification above applies to the retained representative fixtures; this additional download was inspected alongside its document.
- [Recorder-Start-application.png](Recorder-Start-application.png) is the actual 1280 × 800 image with the authored label and spacing, without Studio controls, selection outlines or resize handles.
- [Recorder-Start-handoff.md](Recorder-Start-handoff.md) records the source, reproduction context, authored changes, companion files and native acceptance work.
- [Current-application.png](Current-application.png) captures the unchanged Current application at 1280 × 800. The capture manifest retains the browser's original suggested filename separately from this review filename.

The [capture manifest](../after/capture.json) records the actual downloads and settings. The proposed example was created in a separate fresh browser context after the comparable workspace screenshots. Neither this proposal nor the earlier synthetic approved fixture advances Current.
