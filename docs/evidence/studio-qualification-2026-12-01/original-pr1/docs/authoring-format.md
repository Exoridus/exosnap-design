# Visual authoring and portable experiments

## Integration

Wrap a window or component composition with `StudioEditor` from `src/inspector/StudioEditor.tsx`. Pass its stable `storyId`, appearance globals, optional controlled `enabled` state and callbacks. The wrapper supplies a preview surface, editing toolbar, registered layer tree and property inspector. `Editable` from `src/inspector/Editable.tsx` marks semantic instances with stable IDs, readable names, QML/source paths, explicit container capability and layout metadata. Parent context establishes nesting; an explicit `parentId` can override it. IDs must not depend on sibling position.

The inspector remains separate from application simulation state. Preview routes events to the native composition normally. Edit mode intercepts pointer/click events within the canvas for selection. Plain text is editable only for an eligible string/number child or a registered component with a simple text label. Editing a Button label preserves its control, icon and event handlers; arbitrary nested content is not replaced. The selected instance's source mapping, semantic ID and parent breadcrumbs are available in the **Source & hierarchy** disclosure and included in relevant exports.

Layers and Inspector can be collapsed independently on wide layouts and restored through View. Narrow layouts display one panel at a time; selection opens Inspector. Visibility belongs to workspace presentation, not the document or undo history. Naming, saving, duplication and saved-experiment controls remain in Layers when it is visible; the contextual **Experiment** menu supplies them when it is hidden. Collapsing a panel preserves selection and authored edits.

The optional Storybook manager panel is registered by importing `src/addons/manager.tsx` from the manager configuration. It uses the official manager/preview channel APIs for selection, mode, undo and redo, and receives serializable metadata without DOM references. The same inspector works in the standalone studio without a manager channel.

## Format v1

A new document has `format: "exosnap.design-experiment"`, `version: 1`, `componentVersion: "1"` and the exact released native baseline `cee33654a26bb10e3ad020e62f75e2c4756d337b`. Earlier `69a17774` documents remain readable and require an explicit migration action before their overrides are applied to current components. See [Current, Lab and Targets](current-lab-targets.md) for the workspace boundary, migration provenance, PNG export and TSX reconstruction. It contains:

| Field            | Purpose                                                                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`           | Named experiment, 1–100 characters                                                                                                                               |
| `storyId`        | Origin story identity; explicit product/Workshop compositions can restore in the standalone application, while custom stories require their matching composition |
| `globals`        | Dark/light theme, aqua/sky/violet/magenta accent, German/English locale, numeric viewport width and height                                                       |
| `overrides`      | Stable instance ID → allowed styles, plain text, hidden state and typed component data props                                                                     |
| `tokens`         | Named `--exo-*` appearance/spacing token overrides                                                                                                               |
| `added`          | Added Button, Text, Card or Badge, with stable ID, parent ID and plain text                                                                                      |
| `composition`    | Optional `product`, `workshop` or `custom` discriminator, independent of the origin story                                                                        |
| `scene`          | Optional deterministic `{ surface, scenario }`; required for an explicit product composition                                                                     |
| `sources`        | Optional semantic-ID mappings containing name, source path, parent ID and component descriptor                                                                   |
| `originBaseline` | Optional historical revision retained after explicit baseline migration                                                                                          |
| `target`         | Optional `{ status: "proposed" \| "approved" }` review metadata; absence is treated as Proposed                                                                  |

New Target saves start as Proposed. The explicit Target Status control updates only that saved record's review metadata. Opening a Target in Lab makes a proposed copy; subsequent authored changes and historical-baseline migration also reset an existing Target status to Proposed. Approval never changes Current's baseline or establishes native implementation or visual acceptance. These fields extend version 1 without changing its storage keys; older documents remain readable, while older clients may explicitly reject newly supported fields.

`ElementOverride.props` contains allowlisted data properties. Newly authored prop overrides include an optional `component` descriptor, for example `{ "component": "Button", "props": { "tone": "destructive", "size": "compact", "disabled": true } }`. The descriptor is checked against the registered instance on import. An `Editable` with `component="Button"` and a single React Button child applies those properties to that existing child while preserving its original handlers and other props. This same contract works for added components.

| Component       | Editable data properties                                                    |
| --------------- | --------------------------------------------------------------------------- |
| Button          | Tone, size, disabled, quiet, pill, visual state                             |
| IconButton      | Button properties plus accessible label                                     |
| Badge           | Status tone and dot                                                         |
| Card            | Title and subtitle                                                          |
| TextField       | Label, placeholder, disabled, text/search/email/url/tel/password input type |
| NumberField     | Label, suffix, disabled, minimum, maximum, positive step                    |
| Select / Switch | Label and disabled                                                          |
| Slider          | Label, disabled, minimum, maximum, positive step                            |
| Text            | Plain text and the shared typography/style controls                         |

The property panel shows source defaults and supports an individual reset or resetting all component properties. Changes participate in undo/redo, draft saving, named experiments and JSON/share round trips. Type swaps retain only properties supported by the new component. Added Cards are real Card components and hold their added descendants inside the card.

Live input `value`, `checked`, selection and application callbacks are not design props. They remain owned by the simulated application. Event handlers, arbitrary HTML attributes, class names, HTML insertion, URL-bearing properties, style objects and nested objects cannot cross the component-prop boundary. String properties are plain text with a 200-character limit; required IconButton and Slider labels cannot be blank or whitespace. Numeric values must be finite and bounded, steps positive, and minimum no greater than maximum.

The original version-1 format permitted five untyped primitive keys (`variant`, `size`, `disabled`, `label`, `checked`). Those legacy JSON records remain readable and round-trip unchanged. Runtime application still accepts only valid values for the actual component: supported Button `variant` values map to `tone`, unsupported legacy values are inert, and legacy `checked` does not replace application state. Typed records receive strict component-specific enum/type validation; an incompatible descriptor is rejected. The optional descriptor preserves version-1 documents without changing the version number.

## Validation boundary

JSON and shared links pass through `parseDocument` before entering history or persistence. Validation rejects unknown root or override properties, unsupported format/component versions, an unsupported native baseline, invalid IDs, prototype-related keys, invalid scalar types, parent cycles and unsupported component names. Appearance enums and added component types must be strings; arrays are not coerced into valid-looking values. Target metadata permits only a status field with one of its two string values. Limits are 500,000 JSON characters, 300 overridden elements, 100 additions, 4,000 characters per text field, 200 characters per CSS value, a 240–4096 px viewport width and 120–4096 px height (including compact auxiliary windows).

Styles use an explicit property allowlist. URL values, JavaScript/expression syntax, CSS statements, comments, escapes, HTML delimiters and unknown token references are rejected. Positioning values do not include fixed or sticky; absolute positioning is applied only to children of metadata-declared free-layout parents. Imported documents carry validated data. TSX export builds a known repository-native replay around that data; imported strings are never evaluated as scripts and no export modifies native QML.

Token references use `var(--exo-accent)` and the declared ExoSnap token names. Data URLs and remote resources cannot be imported through style overrides. Imported text renders as text, never as HTML.

Export → Import opens a modal, initially focuses the JSON textarea and keeps Tab navigation inside its controls. Pasted JSON applies through **Apply import**; a selected file follows the same validation path. Invalid input leaves the active document intact. Cancel, Escape or the backdrop dismisses the modal and returns focus. Valid input opens Lab, with explicit migration still required for the historical baseline. A protected unreadable saved draft is not silently replaced by importing another document.

The emitted derived appearance roles are also authorable: `success-ink`, `warning-ink`, `warning-surface`, `error-surface`, `overlay-scrim` and `paused`. They use the same validated token-reference and export rules as the primary palette. Both appearances are covered by a renderer-to-document contract check, so every color emitted by the theme can survive JSON, share-link and CSS handoff. Older clients that do not recognize a newer token reject it explicitly; the importer never silently drops an unknown override.

## Gestures and history

Selection geometry comes from the registered element's current bounding rectangle. Handles correct pointer deltas for the element's displayed scale. Dimensions snap to an 8 px grid; nearby sibling edges and centers produce alignment guides. Alt disables snapping. A completed layer resize or movement gesture produces one undo entry. Movement adjusts layout margins; absolute coordinates are restricted to explicit free-layout containers. Arrow keys nudge by 1 px and Shift-arrow by 8 px when focus belongs to the canvas or layer tree.

Escape during a layer gesture, `pointercancel` or lost pointer capture restores the gesture's initial document and its prior redo branch. Leaving editing or unmounting the gesture also cancels it. Draft autosave waits until the gesture finishes, so intermediate dimensions do not overwrite saved work. Escape outside an active gesture clears selection. Input, textarea, select and content-editable targets retain their own text-editing shortcuts; layer nudge/delete commands do not intercept those fields.

Dragging sibling rows in the layer tree changes CSS `order`. A flow parent is explicitly converted to a column flex layout when needed so reordering changes actual layout. Elements retain their stable identities. Added components are offered only for explicit containers; added cards can themselves contain new elements. Added components support branch duplication, type swap, recursive removal and safe movement between explicit containers. Parent cycles are rejected; native application parents remain application-owned. Native elements can be hidden and reset but arbitrary native compositions are not cloned.

The history retains up to 100 previous document states. A new edit after undo abandons redo. Resetting a property removes its override so its source style becomes visible again. Reset layer and reset all are undoable actions.

## Persistence and sharing

IndexedDB via `idb-keyval` stores a debounced Lab draft per story, up to 50 named experiments and up to 50 independent Targets. Current never applies draft overrides or their appearance. The Lab tab restores its independent temporary document after visiting Targets; only **Open target in Lab** replaces that draft with a proposed copy of the selected Target. A draft autosave is distinct from a named save. The toolbar reports loading, paused autosave, successful saves and specific failures. Named experiments retain their complete document and a saved timestamp. Open and imported documents are validated again.

Initial hydration and explicit open/import actions have separate revisions. Opening Lab while a draft read is pending does not invalidate that read; an explicit document replacement does. Canvas editing waits for the initial read. If a draft is malformed, unsupported, unreadable or cannot restore its composition, its original stored value is protected and draft autosave pauses. Lab offers retry, download of the original data and explicit replacement with the current document. Named experiments and Targets can still be saved separately while protection remains active. Failed recovery or replacement leaves the original stored value in place.

Saved collections use IndexedDB update transactions. Saving an existing readable experiment under the same story/name updates that named record. Each Target save chooses a unique name, starts Proposed and preserves earlier Targets; duplicate names receive a bounded numeric suffix. At capacity, adding another record fails without silently evicting old work. Unreadable records remain stored and are not overwritten merely because their names collide with a new save. Target status updates change only review metadata.

JSON export carries the recorded design state. In Lab and Targets, JSON, TSX, sharing and Native handoff serialize that document without merging later runtime scenes or live registry entries. Creating a new Target intentionally snapshots the visible reproduction context. CSS export includes stable selectors, QML/source references, text suggestions and comments listing component-prop changes for a developer to apply deliberately. The browser does not write repository files.

Share links carry a UTF-8 base64url document in `#design=` while preserving the current story URL. The maximum encoded payload is 16,000 characters; larger experiments must use JSON export. Shared data includes story and appearance/viewport state. Shared links are plain readable data, not encrypted storage. Receiving a shared experiment does not automatically create a named saved experiment.

PNG is a capture of the live rendered application or selected semantic element. The DOM/SVG export embeds same-origin fonts/assets, preserves current form values and scroll offsets, and excludes authoring overlays at logical dimensions. Capture normalizes physical/logical root offsets, counts content-box padding/border once, and shifts direct SVG/text children with their scroll position. Reopen a saved Target before taking matching image evidence. Cross-origin media, operating-system windows, browser-native popups and arbitrary live media/session reconstruction remain outside the export contract.

TSX modules belong in `src/targets/` of this repository and use its locked dependencies, shared `DesignReplay`, product/Workshop composition, global CSS, original fonts and assets. Custom composition wrappers need their original children. Native handoff exports `<name>-handoff.md` from the saved document with source-scoped changes, review status, exact reproduction settings and links only for paths present in the native source inventory. It preserves meaningful CSS/token ordering and names separate JSON, TSX and optional PNG downloads; it does not create those companions or convert React/CSS into native code. See [the QML handoff guide](qml-handoff.md).

## Verification boundary

Model tests cover validation rejection, version compatibility, source-oriented CSS output, Unicode-capable share round trips, undo branching, gesture coalescing, snapping and zoom-corrected dimensions. DOM tests exercise real preview controls, text editing with undo, added component removal/restoration, actual typed child props, preserved event handlers and input state, property resets, incompatible import rejection, component swaps and nested Card additions. DOM tests use an inert ResizeObserver because jsdom has no layout engine; real pixel geometry, pointer capture, IndexedDB reload and manager/preview communication require browser qualification.

### Focused export evidence, 2026-12-01

[Export qualification fixtures](evidence/studio-qualification-2026-12-01/exports/README.md) retain actual downloaded PNGs, generated TSX and a synthetic handoff example. Semantic compilation uses `typescript.createProgram` with the real repository configuration and import resolution. The product and Workshop documents are shared with the rendered-handler cases, and recorded source hashes identify the emitted files. These focused results are separate from final qualification of the complete current branch and from native Qt visual acceptance.

### Historical browser result, 2026-11-29

The following paragraphs record the 2026-11-29 checkpoint and its environment limits. They are retained as historical evidence, not the final-suite result for the 2026-12-01 candidate.

`tests/inspector.spec.ts` contains a complete 15-step authoring workflow, a Storybook manager-channel test and a typed-component-property round trip. All three passed against the integrated production build in a real Firefox browser (45.2 seconds total). The workflow exercised native preview events, orthogonal appearance settings, selection geometry at 50% scale, sizing/spacing, pointer resize, single-gesture undo/redo, keyboard nudge, sibling reorder, added component lifecycle, named IndexedDB save/reload, JSON and source-CSS exports, reset/import equivalence, unsafe-import rejection, share-link reload and restored preview interaction. The typed-property test verified actual native and added Button tone/size/disabled values, named save and draft reload, exact export/import equality, invalid-enum rejection, component reset, the original Record handler, and Settings label/disabled edits while preserving its live selection and navigation state. The manager test opened the initially hidden addon panel before exercising the live channel.

Local verification used cached Firefox revision 1543 with its matching existing Playwright 1.63 runtime. The repository remains pinned to Playwright 1.65.1. Its configured Chromium launch could not run locally because the installed launcher lacked its browser binary; attempting the newer runner against the cached Firefox correctly failed protocol negotiation. The successful compatibility run used a temporary copy of the canonical spec with only the test-runner import redirected. No browser binaries or repository dependencies were replaced. Chromium-specific acceptance is not claimed by that local result.

The browser tests exposed and verified fixes for duplicate added-control wrapper styling and a Storybook build transformation of a dynamic external API import. The manager bridge now loads a local module whose official `storybook/preview-api` import is static; both manager selection and edit-mode switching were subsequently verified.

## Component surfaces and legacy layer frames

New edits on an opted-in Button, IconButton, Card, Badge or form control use an explicit `styleTarget: "component"` and its component descriptor. Visual styles such as padding, background, border, typography and control dimensions reach the real shared component through its typed `style` prop. Form-control styles address the actual input/select/switch/range; their associated label remains part of the semantic field. Margins, item order, flex-item sizing, grid placement and free-layout positioning stay on the layer frame. Percentage sizes establish a responsive frame and fill it with the control.

The inspector exposes **Style target** so the author can deliberately choose the actual component or its layer frame. Older v1 records with no styleTarget retain their original frame semantics unchanged. The extension is optional within v1; older clients reject its unknown field rather than silently applying it to a different element. Component-target imports require a recognized descriptor; switching an added instance to plain Text returns its styles to the frame. Resetting component props keeps any descriptor needed by component styles.

CSS handoff exports use explicit authored selectors for the component surface and a separate frame rule for external layout. Original component defaults and event handlers remain intact. Selection hierarchy and layout operations still refer to the stable semantic layer; a labelled field's layer bounds include its label as well as its control.

At the historical 2026-11-29 checkpoint, the fourth canonical Inspector browser case verified actual Button padding, background and width, a scale-correct resize at 50%, a single undo/redo transaction, explicit target metadata, reset/import equality and the original Record action after returning to Preview. It passed locally in Firefox (8.0 s with the evidence capture). Three additional DOM tests covered the real control style target, preserved controlled Select state, legacy frame behavior and validated/exported selectors. All four Inspector workflows passed across the initial run and focused retries after concurrent browser-process failures; that record does not qualify subsequent branch changes.

## Composition and runtime restoration

Portable v1 documents optionally include `composition: "product" | "workshop" | "custom"`. Product documents require a scene. Workshop documents resolve to the shared `CompositionWorkshop` and canonical `workshop/default` scene. Older Workshop records without the field retain their story-ID-based identity even if they carried the old default `record/ready` scene. The same composition resolver drives JSON/Target restore and TSX export. Custom stories require the original matching composition.

Workbench restores a document's scene, composition and appearance as one operation, using the destination surface's dimension limits. An explicit restore or Current/Lab/Targets boundary remounts only the application simulation; unchanged scene names do not retain source, settings or editor mutations from the previous workspace. Ordinary application callbacks and Preview/Edit within Lab do not remount it.

Runtime navigation, application Settings callbacks and the product surface/scenario selectors update the visible simulation without rewriting the authored document or adding design history. A meaningful authoring action captures the then-visible scene, globals and semantic registrations through `snapshotDocument`; new Target creation also takes that explicit snapshot. Known live Recorder states map to deterministic scenarios at those boundaries, including a paused fixture, while clocks and media sessions remain unportable.

`Workbench` supplies `viewRevision` for deliberate Studio appearance and logical-size changes. Those changes are undoable Lab edits; EnvironmentContext application callbacks do not increment the revision. Presentation zoom, comparison views and panel visibility stay outside the design document. Frozen Lab/Target exports use the recorded context even if Preview subsequently navigates elsewhere. Custom hosts should preserve this distinction between an application callback and a deliberate authoring configuration change.
