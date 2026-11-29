# Source and reference coverage

This document records the catalog/reference and shared-control checkpoint. It distinguishes source coverage, implemented behavior and visual acceptance. The native authority is ExoSnap 0.11.0, `69a17774178de752f59305330ba05a3a8ec08a8a`.

## Reference data

| Evidence layer                   | Current coverage | Meaning                                                             |
| -------------------------------- | ---------------: | ------------------------------------------------------------------- |
| Native QML inventory             | 145 source items | Every catalogued native component has a path, hash and source link. |
| Historical generated registry    |    1,113 entries | Aliases, states and sets; not independent React controls.           |
| Prepared reference compositions  |              614 | Configuration records with source paths and definition hashes.      |
| `(area, scenario)` families      |              219 | Appearance, accent, locale and viewport are grouped under a family. |
| Registered application scenarios |              171 | Source capture scenarios; 161 have native capture evidence.         |
| Native image metadata            |    1,496 records | Every PNG matched the supplied archive hash and decoded.            |
| Public native images             |               14 | Individually reviewed, unchanged originals; about 1 MB total.       |
| Imported visual assets           |               82 | Six fonts, 59 glyphs and 17 brand SVGs, with license provenance.    |

All 614 composition rows remain `webFidelity: not-qualified`. A reference composition is neither a completed React implementation nor a passing visual comparison. Ten registered Settings full-page scenarios have no successful native capture; source-only evidence remains labeled accordingly.

## Foundations and shared controls

The Foundations section contains Welcome, Colors, Typography, Spacing and shape, Motion, Icons, Brand and assets, and Component source map. It shows both appearances and all four accents, keeps fixed-dark roles visible, documents the native 860 × 700 minimum window and distinguishes the preferred 1280 × 720 window from the regular 1280 × 800 reference capture.

The Components section groups examples into seven stories: Buttons, Fields, Selection, Feedback, Overlays, Media and Patterns. Examples use the shared React exports. They exercise controlled fields, bounded numbers, toggles, sliders, segmented choice, progress, notices, menus, dialogs, disclosure, tables, media fixtures and pipeline state. Forced button states are inspectable alongside actual pointer and keyboard interaction. Source footnotes identify the related QML files.

[component-coverage.json](../references/component-coverage.json) maps all 145 native items. Its initial shared-component snapshot records 21 principal controls as implemented, four as composed, 17 as partial and 103 as not implemented. These labels describe a reusable counterpart, not every native property or pixel equivalence. Full-window implementations are developed separately and do not automatically change this conservative source map. Update individual mappings only after reviewing the actual corresponding source and React behavior.

An `implemented` entry has an explicit reusable counterpart implementing the principal semantic control behavior. A `composed` entry is represented inside shared composition or styling. A `partial` entry has a material native drawing rule, behavior or property still absent. A `notimplemented` entry is catalogued without claiming a complete dedicated counterpart.

Original controller art is excluded pending asset-specific attribution. The Brand story's small generic controller is a newly code-drawn teaching fixture and is labeled as a replacement. Synthetic waveform and Editor preview illustrations are similarly distinct from native screenshot evidence.

## Reference browser and comparison

The reference browser searches capture paths, page/state labels and hashes. It filters by suite and public availability, with bounded pagination. Metadata-only entries disclose why an image is absent and allow a local PNG, JPEG or WebP to be opened without uploading it.

The scenario browser groups the 614 rows into 219 families. It exposes source links, configuration counts, native capture availability and launch links to the window simulator. A launch link does not claim that every source scenario is simulated; unsupported states remain source catalog entries. The native application ledger and the active simulator's supported states must be reconciled separately.

`ReferenceCompare` accepts the real React composition as `children` and a reviewed reference ID, capture path or composition key. It supports side-by-side, opacity overlay and CSS `mix-blend-mode: difference` views. It labels dimensional mismatches, offers a browser-local image, and preserves native-image provenance. Image URLs are revoked when replaced or removed. No image is uploaded or added to public evidence by this browser action.

Visual difference is qualitative. It is not a numeric pixel metric, tolerance threshold, rendered image export or automatic acceptance result. Matching source dimensions and typography is necessary before drawing conclusions from the view.

## Verification

Run `npm run verify:references` to check asset hashes and sizes, PNG signatures/dimensions/hashes, safe repository paths, baseline consistency, source-map completeness, composition identities, scenario references and license notices. The initial execution passed 3,799 integrity assertions. It does not requalify native files omitted from the public repository or inspect every possible secret format.

TypeScript compilation passed after the catalog/reference stories were added. Browser workflow, responsive behavior and visual qualification belong to the actual implementation acceptance run. This document does not claim a browser or pixel-equivalence pass from compilation.

See [input-inventory.md](input-inventory.md) for full archive integrity, sensitivity and exclusion findings, and [source-notices.md](source-notices.md) for licensing provenance.
