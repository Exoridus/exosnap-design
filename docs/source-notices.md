# Source and asset notices

## Native ExoSnap provenance

ExoSnap Design is a separate React design workbench based on released ExoSnap 0.11.0. The native source authority is [Exoridus/exosnap at revision cee33654a26bb10e3ad020e62f75e2c4756d337b](https://github.com/Exoridus/exosnap/tree/cee33654a26bb10e3ad020e62f75e2c4756d337b). Supplied historical captures and original imported assets retain their earlier `69a17774178de752f59305330ba05a3a8ec08a8a` provenance; they are not relabelled as released-build screenshots.

The native repository's supplied **GNU General Public License, version 3** is preserved verbatim in [LICENSES/native-GPL-3.0.txt](../LICENSES/native-GPL-3.0.txt). Source-derived definitions, native glyph paths and original brand artwork retain that provenance. No separate relicensing of upstream work is claimed. Exact source paths, source hashes and pinned links are listed in [references/source-manifest.json](../references/source-manifest.json); asset hashes and source pointers are listed in [references/assets.json](../references/assets.json).

The imported brand marks are unchanged SVG originals. The 59 glyph SVGs preserve the exact QML path extraction recorded by the supplied icon index. Their black fill/stroke is an import tint; UI instances may apply semantic colors without rewriting the source asset. The workbench does not imply endorsement or transfer of any brand or trademark rights.

The native source snapshot and the original archives are not redistributed in this repository. Native application code and native production repositories were not modified by this input audit.

## Hanken Grotesk

Copyright 2021 The Hanken Grotesk Project Authors. The six-font source package includes four Hanken Grotesk faces, version 3.013: Regular, Medium, SemiBold and Bold. They are used unchanged.

The supplied **SIL Open Font License 1.1** is preserved in [public/assets/licenses/Hanken-Grotesk-OFL.txt](../public/assets/licenses/Hanken-Grotesk-OFL.txt). The font project identified by that notice is [marcologous/hanken-grotesk](https://github.com/marcologous/hanken-grotesk). Original copyright and license metadata remain embedded in the TTFs.

## IBM Plex Mono

Copyright 2017 IBM Corp. The two supplied IBM Plex Mono faces, Regular and Medium, are version 2.005 and are used unchanged. Their embedded font metadata states the **SIL Open Font License 1.1**. The separate IBM license text was missing from the supplied package.

The official [IBM Plex license](https://github.com/IBM/plex/blob/master/LICENSE.txt) was retrieved from IBM's repository on 2026-11-29 and included unchanged as [public/assets/licenses/IBM-Plex-OFL.txt](../public/assets/licenses/IBM-Plex-OFL.txt). It records the reserved font name “Plex.” The retrieved text has SHA-256 `7e6b2818edbd8f6a01ae80641cc8f16a51080d08fb4e532be3a0b6f74adb07da`. This supplement does not alter the original fonts or their embedded notices.

Both font families remain under their original font license. Preserve their notice texts when redistributing the assets.

## Original native screenshot evidence

Fourteen individually reviewed native captures from the user-supplied reference package are included unchanged. They are supporting evidence of the native application and do not depict the React implementation. [references/public-samples.json](../references/public-samples.json) preserves their hashes, dimensions, source revision and original capture references. The broader [native screenshot index](../references/native-screenshot-index.json) is sanitized metadata, not a redistribution of the complete capture suite.

The Record test card and Editor scenery visible in selected screenshots are native harness fixtures. Screenshot labels and visual content are not represented as separately licensed stock media.

`public/assets/preview-content/record-review-12s.svg` is a reviewed source-derived vector fixture imported unchanged from the supplied design material. It expresses the native `PaintEditSourceFrame` recipe in `app/visual_tests/EditVisualMedia.cpp`, whose source hash is unchanged between the historical and released baselines. Its asset hash, source recipe and bounded differences are recorded in `references/assets.json`. The fixture uses source shapes and bundled font outlines; it contains no captured desktop, private path or third-party photograph. This one reviewed fixture does not authorize publication of the excluded preview or controller-artwork collections. Browser review transport remains interactive React around that fixture.

Settings and expanded Diagnostics reference screenshots showing local harness paths are excluded. No included capture has been cropped, painted over, recolored, resized or recompressed. Capture evidence should remain visually distinct from editable components and from current browser-render acceptance evidence.

## Excluded asset categories

Controller artwork is excluded pending a more specific attribution review. The supplied product asset manifest identifies pinned native paths and hashes, but it contains no separate controller-artwork notice. This is a limited evidence finding, not a claim that the artwork has no license.

The import also excludes native binaries, native implementation snapshots, raw logs, original input archives, `.fig` documents, old Figma authoring scripts, historical screenshots and exported component boards. Their absence does not reduce the recorded source identity: the public manifests retain bounded relative paths, hashes and pinned source links without personal machine metadata.
