# From a Target to native QML

ExoSnap Design supplies a reproducible visual and behavioral specification. Current follows released ExoSnap 0.11.0 at `cee33654a26bb10e3ad020e62f75e2c4756d337b`. The supplied captures retain their historical `69a17774178de752f59305330ba05a3a8ec08a8a` provenance; [product-baseline.json](../references/product-baseline.json) records that distinction. Native implementation happens in the C++/Qt Quick repository, and a later product baseline must be recorded explicitly.

## Hand off one portable Target

Save the Lab design as a named Target and give the native coding agent its portable JSON. The document carries its baseline, source mappings, deterministic scene, appearance, dimensions and authored changes. A PNG or exported TSX is optional when it helps explain the result; no additional artifact bundle is required. See [Current, Lab and Targets](current-lab-targets.md).

Ask: **“Implement this design in ExoSnap and update the design reference.”** The agent uses the document's identities to locate the existing QML/C++ composition, preserves the behavior represented by its controls and verifies the native result. Mention any intended shared-default change or behavior that is not apparent from the Target. Saving or editing a Target leaves Current on the released baseline; Current is updated after the native change and its reference are verified.

Use [component-coverage.json](../references/component-coverage.json) and [source-inventory.json](../references/source-inventory.json) to resolve the native authority. A source path identifies a starting point; the caller or containing layout may own the property being changed. A change to one Record button does not by itself authorize changing every `ExoButton`.

The portable format is documented in [authoring-format.md](authoring-format.md). Keep application-owned values and callbacks separate from design props. For example, changing a NumberField's appearance must preserve the original clip that owns an unfinished edit; the [ownership regression](../tests/editor-number-ownership.test.tsx) is a useful behavioral specification for that boundary.

## Translate layout intent

These are implementation choices to evaluate in the native composition, not automatic substitutions:

| Browser intent                          | Native implementation starting point                                    |
| --------------------------------------- | ----------------------------------------------------------------------- |
| Horizontal or vertical flex composition | `RowLayout` or `ColumnLayout`, with explicit `spacing`                  |
| Grid columns, placement and spans       | `GridLayout`, `Layout.row/column` and row/column spans                  |
| Grow into available space               | `Layout.fillWidth/fillHeight`, with deliberate size constraints         |
| Minimum, preferred and maximum size     | Corresponding `Layout.minimum*`, `preferred*` and `maximum*` properties |
| Component's natural size                | Meaningful `implicitWidth/implicitHeight`                               |
| Gap or grid spacing                     | `spacing`, `rowSpacing` or `columnSpacing`                              |
| Cross-axis alignment                    | `Layout.alignment` on the managed item                                  |
| Absolute/free composition               | Explicit geometry or anchors only in a suitable non-layout container    |

Qt layouts own managed children's geometry. Avoid competing `width`, `height` or anchor bindings on those children; place geometry intent in the layout contract. Source: [Qt Quick Layouts overview](https://doc.qt.io/qt-6/qtquicklayouts-overview.html).

CSS `order` expresses a visual arrangement. In QML, decide whether the approved change belongs in declaration/model order or explicit grid placement. Verify the resulting reading and focus order independently. Preserve the native minimum window size and evaluate long German and English labels at the narrow and wide presets.

## Preserve input and presentation contracts

Qt key events go to the active-focus item and propagate toward parents until accepted. Focus scopes coordinate reusable components. Translate the intended focus owner, event acceptance and return-focus behavior explicitly; a browser `tabIndex`, portal or `:focus-visible` selector is not a complete QML focus policy. Source: [Keyboard focus in Qt Quick](https://doc.qt.io/qt-6/qtquick-input-focus.html).

Retain native menus/dialogs, accessibility names, commit/cancel boundaries, disabled rules and transaction ownership. Reproduce a local fixture's user-visible sequence using real application services where appropriate. A synthetic diagnostic action opening Audio settings is a navigation specification; it does not define a native repair algorithm.

Use the same font files, weights, sizes, line-height intent and truncation behavior, then inspect the Qt result. Browser and Qt text rendering can wrap differently. Translate duration and easing intent into the existing native animation architecture and verify interruption, reversal and reduced-motion behavior where supported. Use original SVG resources and the pinned optical branding rules.

## Compare equivalent captures

Qt generally exposes device-independent geometry and maps it to physical pixels using the device pixel ratio; image buffers have their own pixel dimensions. Record both logical window size and device scale. Do not interpret the Studio's presentation zoom as a new native window size. Source: [Qt High DPI](https://doc.qt.io/qt-6/highdpi.html).

Capture the native change using the same scenario, appearance, accent, locale, logical dimensions and equivalent media fixture. Record native media-surface differences separately from layout differences. Review text, clipping, focus, overlays, window chrome and transitions alongside the still-functional React experiment.

Attach the implementation commit and verification evidence to the native review. Update the design mapping or acceptance record only for the behavior and reference composition actually reviewed. An exported CSS suggestion, passing browser workflow or matching source hash does not establish a native visual acceptance result.
