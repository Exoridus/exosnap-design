# Input inventory and import boundary

Archive audit date: 2026-11-29. Current product authority is released **ExoSnap 0.11.0** at `cee33654a26bb10e3ad020e62f75e2c4756d337b`. The imported package and native captures retain their original `69a17774178de752f59305330ba05a3a8ec08a8a` provenance. [Product baseline](../references/product-baseline.json) records the released-source reconciliation; the import checks below describe the supplied archives.

The supplied archives are readable and internally consistent. The portable `exosnap-design/` subtree supplies source-backed tokens, QML inventories, component recipes, composition metadata and asset provenance. This project imports a small, reviewed subset. The original archives, source snapshots, raw logs, `.fig` documents and generated Figma importer code are not part of the public repository.

The 614 prepared compositions are reference data. Their presence does not establish 614 implemented screens, completed stories, successful Figma execution or browser visual equivalence. The source package explicitly reports zero imported application frames and zero paired application render comparisons. Web qualification must be recorded separately against the actual React implementation. See [the machine-readable input inventory](../references/input-inventory.json) and [scenario catalog](../references/scenarios.json).

## 1. Archive identity and extraction

| Supplied archive                            | Compressed bytes | Files | Uncompressed bytes | Integrity  |
| ------------------------------------------- | ---------------: | ----: | -----------------: | ---------- |
| `ExoSnap-0.11.0-Screenshot-Referenz(2).zip` |       93,194,665 | 2,620 |         98,585,429 | CRC passed |
| `ExoSnap-Design-Imports-Finished(1).zip`    |       60,834,453 | 1,091 |        120,472,115 | CRC passed |

SHA-256 identities:

- Screenshot archive: `5f61cfbadc79328687fde690142a4a27aec1924e5f7e652b0920d2b1504f53fa`
- Design imports archive: `1d62c0e602b944f6a96cbebd5153d4d1f340f1a313a27678531aa40b4bb474f3`

The design archive contains two nested ZIP exports. The Components export contains 183 files and 1,263,662 uncompressed bytes; the Foundations export contains six files and 2,232,374 uncompressed bytes. Both passed CRC. Their hashes are retained in the inventory. They are supplementary exports and were not used as an implementation authority.

Extraction checked every entry for absolute paths, parent traversal, Windows drive prefixes, repeated target names and symlink entries before writing it. No unsafe entries were found. No archived script, executable, plugin or document was executed. Nested archives were extracted separately with the same checks.

The portable subtree contains **820 files**. Hash grouping found 814 distinct file contents, with five duplicate groups and six extra byte-identical copies. These are explainable package duplication: the GPL text appears twice, one generator has two spellings, the brand/idle mark is repeated, the recording loop closes with a duplicate frame, and two controller source SVGs match. Controller assets remain excluded from this import.

The native screenshot archive contains 1,496 PNGs, 1,094 logs, 15 HTML indexes and 15 JSON documents. Its PNGs have 1,250 distinct hashes: 61 duplicate groups account for 246 repeated images. Repeated captures across suites and aliases remain distinct evidence records; their duplicate bytes are not evidence of corruption.

## 2. Evidence checked against the actual files

| Check                                                                   |        Result |
| ----------------------------------------------------------------------- | ------------: |
| Imported source-snapshot files matching the package's original manifest |     173 / 173 |
| Original asset files matching asset-manifest hashes                     |     385 / 385 |
| Extracted QML glyph SVGs matching icon-index hashes                     |       59 / 59 |
| Bundled native samples matching sample-manifest hashes                  |       20 / 20 |
| Native PNGs matching screenshot-index hashes                            | 1,496 / 1,496 |
| Native PNGs fully decoded without pixel-decoding errors                 | 1,496 / 1,496 |

The older package screenshot index has 1,527 records: the same 1,496 native captures plus 31 historical or feature references. The dedicated screenshot archive contains all 1,496 native hashes and none of those 31 historical records. The historical entries were not imported.

The native application manifest reports **964 successful captures out of 1,026 attempts**. The 62 failed attempts comprise 60 Settings full-page cases and two Editor cases. The accents suite records 48 successful attempts. The supplied suite also includes 20 tall Settings profile images, 52 Setup images and 184 Updater images. These counts describe the native harness, not this React project's test results.

The native build manifest identifies a clean baseline and executable hash `b008acc93803777732c9b2224ec5d410afd11e82a7acb4b651b896dd3babe16c`. The evidence is an offscreen/software capture suite. It does not qualify hardware rendering or a native release.

## 3. Source authority and reusable structure

Authority is released native QML/C++ source, then matched native captures, then source-backed definitions, original assets and supplementary exports. The released checkout was compared with all 173 imported source files: 143 of 145 QML items are unchanged; AppShell.qml, DiagnosticsWorkspace.qml and QuickApplication.cpp differ. Current paths, hashes and immutable repository URLs are preserved in [source-manifest.json](../references/source-manifest.json); [product-baseline.json](../references/product-baseline.json) retains both revisions and the changed-file hashes. The native source snapshot itself is not redistributed.

[source-inventory.json](../references/source-inventory.json) contains all **145** catalogued QML items: 47 controls, 87 surface components and 11 screens. Each item retains its source path and hash, properties, geometry rules, component dependencies, theme tokens and accessibility metadata. A presentation group is provided for a component browser; it does not replace the original role.

The old registry has **1,113 entries** containing generated aliases, states and sets. It is not a catalog of 1,113 independent product controls. [component-registry.json](../references/component-registry.json) preserves those aliases and source pointers without obsolete Figma node IDs. Source-unsupported legacy variants are explicitly flagged. React components should be shared across appearance, accent, locale, viewport and state configurations.

The searchable catalog contains 614 reference compositions across 219 `(area, scenario)` groups. It separately preserves all 171 registered application scenarios; 161 have native capture evidence and ten Settings full-page scenarios have failed captures only. Every composition has a stable semantic ID, source paths, original definition hash, configuration axes, capture references and an explicit `not-qualified` web-fidelity status.

| Product area         | Reference compositions |
| -------------------- | ---------------------: |
| About                |                      9 |
| Diagnostics          |                     46 |
| Editor               |                    131 |
| Logs                 |                      9 |
| Overlays and dialogs |                     68 |
| Desktop overlays     |                     60 |
| Record workflows     |                     46 |
| Record               |                     50 |
| Settings             |                     77 |
| Setup                |                     26 |
| Updater              |                     92 |
| **Total**            |                **614** |

The source package's three documentation boards are excluded from this application count. Its live Figma counts are historical checkpoint information and are not treated as React implementation coverage.

## 4. Native foundations preserved

[native-tokens.json](../src/tokens/native-tokens.json) retains the canonical resolved values and their source hashes. Additional source formulas, brand rules, typography, effects and control recipes are in [foundations.json](../references/foundations.json).

| Contract                                 | Native value                                          |
| ---------------------------------------- | ----------------------------------------------------- |
| Default appearance and accent            | Dark, Aqua                                            |
| Appearance axes                          | Dark, Light                                           |
| Accent axes                              | Aqua, Sky, Violet, Magenta                            |
| Sans family and weights                  | Hanken Grotesk: 400, 500, 600, 700                    |
| Mono family and weights                  | IBM Plex Mono: 400, 500                               |
| Native minimum window                    | 860 × 700                                             |
| Preferred native window                  | 1280 × 720                                            |
| Regular capture viewport                 | 1280 × 800                                            |
| Other principal capture viewports        | 860 × 700, 1600 × 1000                                |
| Title band                               | 40 px                                                 |
| Compact, standard, large control heights | 30, 36, 44 px                                         |
| Quick UI spacing                         | 4, 8, 12, 16, 24, 32 px                               |
| Shared C++ medium spacing                | 14 px; distinct from Quick UI 12 px                   |
| Radii                                    | 6, 8, 10, 14 px; pill                                 |
| Page padding / maximum content width     | 24 / 1160 px                                          |
| Regular and wide thresholds              | 1000 / 1360 px                                        |
| Settings two-column threshold            | Content width 1000 px; effective window width 1064 px |
| Motion tokens                            | 90 / 140 ms                                           |

Dark surfaces are `#0E0E10`, `#151517`, `#1C1C1F` and `#242428`; primary text is `#F1F1EF`. Light surfaces are `#DCE0E7`, `#F4F5F8`, `#FCFCFD` and `#E8EAF0`; primary text is `#171B24`. Aqua is `#9BD9D2` in Dark and `#127C74` in Light. Fixed-dark preview/overlay tokens and independently themed shell tokens remain distinct from the selected application appearance.

The native navigation is Record, Edit, Settings, Diagnostics and About. Logs belongs within Diagnostics. Setup uses 480 × 300 decision windows or 480 × 176 status windows; Updater uses 480 × 176. Editor panels use source constraints, including a 40 px rail, a 300 px default panel and a 240 px minimum panel. These are desktop contracts; responsive webpage behavior should not silently reinterpret them as mobile application designs.

## 5. Public import and exclusions

The original public asset import contains **82 files**: six unchanged TTF font files, 59 unchanged QML-extracted glyph SVGs and 17 unchanged brand mark SVGs, totaling 642,504 bytes excluding notice texts. The current manifest contains **83 assets** after adding the explicitly synthetic review-frame SVG derived from the native `PaintEditSourceFrame` recipe. [assets.json](../references/assets.json) records each asset's hash, source path, processing and license. SVGs were parsed and checked for script elements, foreign objects, event handlers and external resource references; none were found in the imported set.

Fourteen native samples are copied byte for byte to `public/references/`, totaling **1,029,569 bytes**. Every included sample was visually inspected. They cover Record ready/recording in both appearances, Editor default/crossfade/selected-clip in both appearances, the live healthy Diagnostics view, About, Setup install and Updater download. Their status is original native evidence, not a web render. [public-samples.json](../references/public-samples.json) records each image's exact hash, dimensions, configuration and matching composition keys.

Six bundled samples are excluded: four Settings screenshots and two Diagnostics reference screenshots visibly contain harness machine paths. No screenshot was retouched or silently sanitized. The other 1,482 native images remain metadata-only in the public [native screenshot index](../references/native-screenshot-index.json).

The following are also excluded from public imports:

- All original ZIPs, nested export ZIPs, `.fig` files, Figma result ledgers, plugin code and old generated authoring batches.
- All 1,094 raw native capture logs, capture command lines, environment paths and local checkout/extraction metadata.
- The native source snapshot, compiled binaries and native build outputs.
- Original standalone preview and waveform files. The included Editor screenshots remain unchanged native evidence; the browser review frame is a separately documented source-derived synthetic SVG, not imported recorded media.
- Controller artwork. The archive has pinned product provenance but no separate controller-asset attribution or license record was found. This omission is recorded as an unresolved attribution question, not an assertion that the artwork is unlicensed.
- Historical and feature screenshots, entire component-board exports and unused duplicate asset copies.

Text scanning found obsolete workspace paths in 14 portable-package files and user-path patterns in six files, mainly generic harness fixtures. The public JSON projections omit those metadata fields or replace incidental fixture paths with an explicit omission label. Pattern checks found no private-key headers, GitHub token patterns or AWS access-key patterns in the portable text files. This is a bounded pattern and visual review, not a guarantee about every possible secret format in excluded binary documents.

## 6. Licensing and remaining qualification

Native source and product artwork retain their supplied GPL version 3 license text and attribution. Hanken Grotesk retains the supplied OFL 1.1 text. Both IBM Plex Mono fonts embed IBM's copyright and OFL 1.1 metadata, but the archive lacked a separate IBM notice text; the official IBM Plex license was retrieved and included unchanged. See [source-notices.md](source-notices.md) for the exact paths and provenance.

The audit establishes file integrity, baseline traceability, a bounded public import and data completeness. It does not establish a passing React render, keyboard behavior, interaction behavior, native pixel fidelity or release qualification. Source-only Settings full-page references, approximation-sensitive Qt color/shadow rounding, font rasterization, animated brand phases, waveform bucketing, timeline thumbnail timing and unimplemented scenario behaviors require separate acceptance evidence.

The historical native Updater captures retain their original `0.9.0-rc4 → 0.9.0-rc5` version strings. The historical About captures retain `0.11.0-dev` and the unofficial-build indication. Those images are preserved as capture evidence; Current's About surface follows the released source baseline and reports unavailable binary build facts explicitly.
