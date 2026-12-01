# Export qualification — 2026-12-01

This records focused export work on the design repository, starting from `7249023849b053b51e8525f30b520d1ffcd8bfd0`. The after images were captured from the candidate working tree. The accepted native source remains ExoSnap v0.11.0 / `cee33654a26bb10e3ad020e62f75e2c4756d337b`.

The subsequent review fixes and all four focused PNG regressions passed against the rebuilt production candidate **`bb28161e15f5df66c54330f78ef24bf965797554`**, tree **`389cab40122cc2f0349812a4f5b244de988b90de`**. The Settings image pair below records the earlier selected-bounds/scrollbar/control-styling fixes; it is not relabelled as a new capture from that later revision.

These are actual React browser exports. No QML was generated or validated, no native repository was changed, and these checks do not establish native visual equivalence. Final integrated production-browser counts are recorded by the root qualification pass; they are not inferred from the focused results below.

## PNG behavior and fixes

PNG export uses the actual rendered application or selected semantic element at logical pixel dimensions. Application capture records the visible contents of scroll containers within the application bounds. It does not stitch the full scrollable document. Preview scaling changes presentation without changing the exported pixel dimensions. Studio selection boxes, guides, resize controls and explicitly excluded nodes remain outside the capture.

Three defects were reproduced and corrected in [capture.ts](../../../src/inspector/capture.ts):

1. Computed logical insets retained a selected frame's original placement despite resetting physical left/top, moving its contents outside the PNG. The capture root now removes those placement aliases before establishing its own origin.
2. Reusing an element's measured outer width and height as content-box dimensions counted padding and borders twice. The capture root now uses its measured border box and clears conflicting root size constraints.
3. SVG `foreignObject` rendering introduced additional scrollbars and lost the shared range input's track/thumb pseudo-element styling. Capture now freezes the existing clipped viewport and embeds those control rules alongside fonts.

The selected-element regression uses a real Workshop heading with a 200 × 80 content area, 20 px padding, 8 px borders and relative offsets. Its exported border box is **256 × 136 px at both 50% and 100% preview scale**. All four colored edges survive, and export leaves the live element's offsets and box-sizing unchanged. The application regression exports scrolled Settings through the visible Export menu and verifies its slider track, thumb, background and unchanged scroll offset. See [the browser tests](../../../tests/export-qualification.spec.ts).

### Actual Settings exports

The retained pair uses the standard Settings scene, dark theme, aqua accent, German locale, a 1280 × 800 logical viewport and a 1000 px settings scroll offset. Both files are complete application PNG exports from Chromium; they contain the live React composition rather than a substituted reference image.

| Before                                                                | After                                                               |
| --------------------------------------------------------------------- | ------------------------------------------------------------------- |
| ![Settings PNG before the capture fixes](exports/settings-before.png) | ![Settings PNG after the capture fixes](exports/settings-after.png) |

Pixel samples use zero-based coordinates and RGBA bytes. The values were read independently from the saved PNGs with Pillow. The sampled locations and native token values explain the visible changes; this is a focused capture regression, not a whole-image native parity score.

| Sample        | Coordinate    | Before                                   | After                                        |
| ------------- | ------------- | ---------------------------------------- | -------------------------------------------- |
| Slider track  | `(1050, 170)` | `[21, 21, 23, 255]` — surface background | `[155, 217, 210, 255]` — aqua accent         |
| Slider thumb  | `(1123, 170)` | `[155, 217, 210, 255]` — accent          | `[241, 241, 239, 255]` — text color          |
| Bottom center | `(640, 796)`  | `[103, 103, 108, 255]` — added scrollbar | `[14, 14, 16, 255]` — application background |

The machine-readable measurements are in [comparison.json](exports/comparison.json). Original fonts and same-origin assets remain embedded by the capture implementation. Cross-origin media, operating-system popups and native Windows rasterization remain outside this qualification.

### Review follow-up: immutable snapshots and owned product menus

Independent review found two additional capture defects. Both were reproduced against the existing production build at `0c98ef6` before changing the implementation:

- **A live view could change during asset loading.** The previous recursive capture awaited resources between DOM reads, allowing one PNG to contain values from different moments. Capture now waits for fonts, invokes an optional `validateSnapshot` callback, then synchronously copies all computed styles, form values, text, canvas pixels, scroll offsets, image URLs, pseudo-element rules, stylesheet strings and URL context. Subsequent asynchronous resource embedding reads only the detached snapshot. The callback lets the Target caller reject a stale Target/view before any DOM is copied.
- **A visible shared product Menu could be absent from the PNG.** The shared Menu renders outside the application subtree through a portal. Capture now follows `aria-controls` and `aria-owns` links from the captured product subtree, rejects excluded/hidden/root-containing nodes, removes nested duplicate roots and snapshots the owned external elements synchronously. Their rendered positions and scale are converted into logical coordinates and clipped to the captured application bounds. Workspace menus are not discovery roots.

The delayed-resource regression starts a normal application PNG, pauses one capture resource request, then changes the actual live application from Recorder/dark to Settings/light. It also changes a controlled probe's canvas pixels, image source, scroll position and pseudo-element color, and clears its input value and text node. The old exporter returned the later blue value `[17, 68, 238, 255]` at all four colored sample points instead of the original orange `[238, 68, 17, 255]`. The candidate preserves the original four orange samples and the original input/text ink after the live view has changed. Programmatic application events deliberately exercise the capture contract independently of the workspace's busy/inert boundary.

The portal regression opens the actual Settings **Preset actions** shared Menu and assigns it a distinctive purple background for pixel identification. The old exporter returned the underlying Settings surface `[21, 21, 23, 255]` at both sampled edges. The candidate returns the visible menu's `[106, 34, 204, 255]` at both edges, at **50% and 100% preview scale**, while leaving the live menu open. This test color belongs to the regression fixture and does not change the product palette.

Both old-build runs failed by those intended pixel assertions, with no renderer crash. The rebuilt candidate passed these two cases together with the existing selected-bounds and scrolled-slider cases: **4/4 passed in 17.0 seconds**, one Chromium worker, no retries or renderer crashes.

## React source and deterministic documents

[tsxSuggestions](../../../src/inspector/tsx.ts) emits a repository-native component using `DesignReplay` plus the registered product scenario or Workshop implementation. A custom composition explicitly requires its original React children. The generated module preserves baseline provenance, the deterministic scene, appearance, logical dimensions and validated authored changes.

[serializeDocument](../../../src/inspector/serialize.ts) sorts unordered metadata for stable diffs. It retains added-element order, CSS declaration order and the order of colliding prefixed/unprefixed token aliases because those orders affect rendering. It does not add timestamps. The focused regression proves that changing insertion order in equivalent metadata does not change the emitted source, while shorthand/longhand CSS precedence and added content remain intact.

[portableDocument](../../../src/inspector/document.ts) also discards unrelated historical source mappings before validation. It retains current registrations, authored override/addition IDs, their parents and known source ancestors; current registrations replace stale mappings. This prevents navigation history from consuming the 500-source limit while preserving authored offscreen provenance. Ancestor traversal terminates for cyclic metadata permitted by existing documents. The three [source-retention regressions](../../../tests/portable-sources.test.ts) failed against the earlier behavior and passed after the change.

The generated file belongs in this repository's `src/targets/` directory. Its runtime dependencies are the repository's React runtime, shared components, CSS, Hanken Grotesk/IBM Plex Mono fonts and public assets. Its imports and asset base URL rely on the existing build configuration. The new [TSX tests](../../../tests/tsx-export.test.tsx) typecheck the actual emitted product, Workshop and custom modules through a TypeScript program with their real imports. The existing [portability tests](../../../tests/authoring-portability.test.tsx) also execute the emitted source, render the actual shared compositions and exercise original application handlers.

JSON and TSX reproduce the deterministic starting composition and authored design changes. They do not serialize arbitrary live media projects, elapsed recording time, temporary menus or every transient application interaction. Recording, encoding, installation, devices and media processing remain browser simulations. Native agents must implement the intended change within the mapped QML/C++ boundaries and obtain native behavior/capture review before Current's accepted baseline advances.

## Target ZIP helper

[createArchive](../../../src/inspector/archive.ts) provides a dependency-free stored ZIP writer. Files have stable filename order, UTF-8 names, CRC-32 values, valid local/central-directory offsets and fixed `1980-01-01 00:00:00` timestamps. The helper rejects traversal, absolute paths, reserved filenames and case-insensitive duplicates. Reversing the input file order produces identical bytes.

The target bundle integration assembles these four files:

| File             | Purpose                                                                          |
| ---------------- | -------------------------------------------------------------------------------- |
| `design.json`    | Validated, deterministically serialized Target document.                         |
| `Design.tsx`     | Replay through the real repository React components.                             |
| `screenshot.png` | Rendered Target scene at export time.                                            |
| `HANDOFF.md`     | Intended change, reproduction settings, source mappings and acceptance criteria. |

The focused archive check verified the helper independently of the final bundle UI. Its fixture contained handoff text, the actual 154,528-byte Settings PNG, UTF-8 text and an empty file. Python's standard-library `zipfile.testzip()` and `unzip -t` both accepted it. Extraction reproduced the original PNG and text bytes, all timestamps matched the fixed date, and reversed input order yielded identical archive bytes. The archive fixture was an inspection aid and is not retained as a product handoff artifact. Final bundle UI verification belongs to the integrated browser pass.

## Checks actually run

| Check                                                                                                                 | Observed result                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test -- tests/tsx-export.test.tsx tests/authoring-portability.test.tsx`                                          | **9 tests passed in 2 files**; 6.17 seconds. Includes full semantic typechecking of three emitted module kinds and actual generated-component rendering/interaction.                                        |
| `node node_modules/vitest/vitest.mjs run tests/archive.test.ts --maxWorkers=1`                                        | **11 tests passed in 1 file**. Final focused repeat: 316 ms.                                                                                                                                                |
| `node node_modules/vitest/vitest.mjs run tests/portable-sources.test.ts --maxWorkers=1`                               | **3 tests passed in 1 file**, 1.12 seconds, after three intended failures against the old implementation.                                                                                                   |
| `playwright test tests/export-qualification.spec.ts --workers=1` against Vite configured with `/studio/` as its base  | **2 tests passed**, 8.5 seconds, Chromium 158.0.8127.0; no retry in that run.                                                                                                                               |
| Two new snapshot/portal browser cases against the existing production `0c98ef6` build, one worker                     | **2 intended pixel-assertion failures**; no renderer crash.                                                                                                                                                 |
| `playwright test tests/export-qualification.spec.ts --workers=1 --reporter=list` against rebuilt production `bb28161` | **4 tests passed**, 17.0 seconds, Chromium 158.0.8127.0. Individual durations: selected bounds 4.1 s; scrolled slider 4.2 s; immutable snapshot 1.6 s; owned Menu portal 6.1 s. No retry or renderer crash. |
| ESLint and Prettier on the four export implementation files and three new test files                                  | Passed.                                                                                                                                                                                                     |
| `git diff --check` on the owned export files                                                                          | Passed.                                                                                                                                                                                                     |
| Python `zipfile.testzip()` and `unzip -t` on the generated ZIP fixture                                                | Passed; binary/text extraction and deterministic bytes independently checked.                                                                                                                               |

The deterministic-source test first failed on metadata ordering. The selected-PNG regression first failed on missing/clipped edge pixels. The saved Settings before/after pair independently demonstrates the missing track, incorrect thumb and added scrollbar. Archive tests first failed against an empty implementation before the valid writer was added.

Exploratory browser work included three Chromium renderer crashes and one timeout from serving the production `/studio/` route with an incorrect Vite asset base. That configuration caused glyph requests to receive HTML fallback pages; the exporter reported the resource failure explicitly. The initial focused UI-export run used the correct Vite base and passed both then-existing tests. The later production run passed all four cases as recorded above. These exploratory failures are retained here rather than being presented as a clean full-suite qualification.

No complete unit suite, reference-integrity gate, production build or integrated production-browser total is claimed by this focused report. Those gates run serially in the root qualification pass.
