# Visual authoring and portable experiments

## Integration

Wrap a window or component composition with `StudioEditor` from `src/inspector/StudioEditor.tsx`. Pass its stable `storyId`, appearance globals, optional controlled `enabled` state and callbacks. The wrapper supplies a preview surface, editing toolbar, registered layer tree and property inspector. `Editable` from `src/inspector/Editable.tsx` marks semantic instances with stable IDs, readable names, QML/source paths, explicit container capability and layout metadata. Parent context establishes nesting; an explicit `parentId` can override it. IDs must not depend on sibling position.

The inspector remains separate from application simulation state. Preview routes events to the native composition normally. Edit mode intercepts pointer/click events within the canvas for selection. Plain text is editable only for an eligible string/number child or a registered component with a simple text label. Editing a Button label preserves its control, icon and event handlers; arbitrary nested content is not replaced. Source mapping is displayed beside the selected instance and included in CSS suggestions.

The optional Storybook manager panel is registered by importing `src/addons/manager.tsx` from the manager configuration. It uses the official manager/preview channel APIs for selection, mode, undo and redo, and receives serializable metadata without DOM references. The same inspector works in the standalone studio without a manager channel.

## Format v1

A new document has `format: "exosnap.design-experiment"`, `version: 1`, `componentVersion: "1"` and the exact released native baseline `cee33654a26bb10e3ad020e62f75e2c4756d337b`. Earlier `69a17774` documents remain readable and require an explicit migration action before their overrides are applied to current components. See [Current, Lab and Targets](current-lab-targets.md) for the workspace boundary, migration provenance, PNG export and TSX reconstruction. It contains:

| Field       | Purpose                                                                                                    |
| ----------- | ---------------------------------------------------------------------------------------------------------- |
| `name`      | Named experiment, 1–100 characters                                                                         |
| `storyId`   | Stable target composition; imports for another open story are rejected                                     |
| `globals`   | Dark/light theme, aqua/sky/violet/magenta accent, German/English locale, numeric viewport width and height |
| `overrides` | Stable instance ID → allowed styles, plain text, hidden state and typed component data props               |
| `tokens`    | Named `--exo-*` appearance/spacing token overrides                                                         |
| `added`     | Added Button, Text, Card or Badge, with stable ID, parent ID and plain text                                |
| `target`    | Optional review metadata: status, originName, intent, acceptanceCriteria and approvedBy                    |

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

Product documents may include `development: { "version": "0.12", "sourceCommit": "6eeebec5f805cac09e342285cc8f029ba61b2c6c" }`. This optional v1 extension is valid only with the accepted released baseline and a product composition. It does not change `baseline`. Only the pinned version/commit pair is supported; extra keys and unknown revisions are rejected. A `v012-` scene requires this metadata and an exact registered surface/scenario pair. Older documents without the field keep their released behavior. Older clients that do not recognize it reject it explicitly.

Product restoration validates the declared scene against existing presets, inspected aliases and registered development states. It never silently substitutes Ready for an unknown state. The same guard protects imports, shared links, saved experiments, draft/recovery hydration and portable handoff. Unsupported stored draft/recovery bytes remain downloadable instead of being overwritten. A source-free restored document acquires mappings only from registrations inside its actual restored canvas.

JSON and shared links pass through `parseDocument` before entering history or persistence. Validation rejects unknown root or override properties, unsupported format/component versions, an unsupported native baseline, invalid IDs, prototype-related keys, invalid scalar types, parent cycles and unsupported component names. Limits are 500,000 JSON characters, 300 overridden elements, 100 additions, 4,000 characters per text field, 200 characters per CSS value, a 240–4096 px viewport width and 120–4096 px height (including compact auxiliary windows).

Styles use an explicit property allowlist. URL values, JavaScript/expression syntax, CSS statements, comments, escapes, HTML delimiters and unknown token references are rejected. Positioning values do not include fixed or sticky; absolute positioning is applied only to children of metadata-declared free-layout parents. Exports are authoring suggestions, not executable scripts or native QML modifications.

Token references use `var(--exo-accent)` and the declared ExoSnap token names. Data URLs and remote resources cannot be imported through style overrides. Imported text renders as text, never as HTML.

The emitted derived appearance roles are also authorable: `success-ink`, `warning-ink`, `warning-surface`, `error-surface`, `overlay-scrim` and `paused`. They use the same validated token-reference and export rules as the primary palette. Both appearances are covered by a renderer-to-document contract check, so every color emitted by the theme can survive JSON, share-link and CSS handoff. Older clients that do not recognize a newer token reject it explicitly; the importer never silently drops an unknown override.

## Gestures and history

Selection geometry comes from the registered element's current bounding rectangle. Handles correct pointer deltas for the element's displayed scale. Dimensions snap to an 8 px grid; nearby sibling edges and centers produce alignment guides. Alt disables snapping. Resize and movement gestures are coalesced into a single undo entry. Movement adjusts layout margins; absolute coordinates are restricted to explicit free-layout containers. Arrow keys nudge by 1 px and Shift-arrow by 8 px. Escape cancels an active gesture and restores its starting document plus redo branch; outside a gesture it clears selection. Pointer cancellation, lost capture and switching out of Edit also cancel unfinished gestures.

Dragging sibling rows in the layer tree changes CSS `order`. A flow parent is explicitly converted to a column flex layout when needed so reordering changes actual layout. Elements retain their stable identities. Added components are offered only for explicit containers; added cards can themselves contain new elements. Added components support branch duplication, type swap, recursive removal and safe movement between explicit containers. Parent cycles are rejected; native application parents remain application-owned. Native elements can be hidden and reset but arbitrary native compositions are not cloned.

The history retains up to 100 previous document states. A new edit after undo abandons redo. Resetting a property removes its override so its source style becomes visible again. Reset layer and reset all are undoable actions.

## Persistence and sharing

IndexedDB via `idb-keyval` stores a debounced Lab draft per story, up to 50 named experiments and up to 50 independent Targets. Current never applies draft overrides or their appearance. Returning to Lab explicitly reopens temporary work. A draft autosave is distinct from a named save. The toolbar reports that distinction and reports unavailable storage rather than pretending a save succeeded. Named experiments retain their complete document and a saved timestamp. Open and imported documents are validated again. Atomic updates preserve concurrent saves, unreadable records and unmodified wrapper metadata. Automatic preservation uses a separate insert-or-reuse transaction: it allocates a free copy name against current records, including unreadable occupied names, and never invokes the explicit named-save replacement path. Equivalent named content can receive missing source mappings without changing its authored content, save timestamp or opaque wrapper fields. Limits reject new entries without eviction. A synchronous localStorage journal at `exosnap-design:v1:recovery:<workspaceStoryId>` protects completed edits while the IndexedDB save is pending. Successful saves clear only a matching recovery, so an older completion cannot remove newer edits. A failed outgoing save also stays downloadable in memory; if both browser stores are unavailable that in-memory copy requires the tab to remain open. Invalid journal bytes are retained for explicit download/discard. The protected-draft action reads and downloads the original IndexedDB text byte-for-byte, including unsupported or malformed JSON, without invoking the current schema parser. Non-string records are exported as JSON when representable; errors retain the originals.

Optional `target` metadata contains `status: "proposed" | "approved"`, `originName` (1–100 characters), `intent` (up to 2,000 characters), and up to 30 nonempty `acceptanceCriteria` (1,000 characters each). Only an approved snapshot has `approvedBy` (1–100 characters). Old documents without metadata remain valid and old Targets are shown as proposed. Target creation always creates a proposed independent copy; opening one for editing removes approval. Local review metadata never advances the accepted native baseline. Versions and existing IndexedDB keys are unchanged.

JSON export carries all design state. CSS export includes stable selectors, QML/source references, text suggestions and comments listing component-prop changes for a developer to apply deliberately. The browser does not write repository files.

Share links carry a UTF-8 base64url document in `#design=` while preserving the current story URL. The maximum encoded payload is 16,000 characters; larger experiments must use JSON export. Shared data includes story and appearance/viewport state. Shared links are plain readable data, not encrypted storage. Receiving a shared experiment does not automatically create a named saved experiment.

## Verification boundary

Model tests cover validation rejection, version compatibility, source-oriented CSS output, Unicode-capable share round trips, undo branching, gesture coalescing, snapping and zoom-corrected dimensions. DOM tests exercise real preview controls, text editing with undo, added component removal/restoration, actual typed child props, preserved event handlers and input state, property resets, incompatible import rejection, component swaps and nested Card additions. DOM tests use an inert ResizeObserver because jsdom has no layout engine; real pixel geometry, pointer capture, IndexedDB reload and manager/preview communication require browser qualification.

### Browser result, 2026-11-29

`tests/inspector.spec.ts` contains a complete 15-step authoring workflow, a Storybook manager-channel test and a typed-component-property round trip. All three passed against the integrated production build in a real Firefox browser (45.2 seconds total). The workflow exercised native preview events, orthogonal appearance settings, selection geometry at 50% scale, sizing/spacing, pointer resize, single-gesture undo/redo, keyboard nudge, sibling reorder, added component lifecycle, named IndexedDB save/reload, JSON and source-CSS exports, reset/import equivalence, unsafe-import rejection, share-link reload and restored preview interaction. The typed-property test verified actual native and added Button tone/size/disabled values, named save and draft reload, exact export/import equality, invalid-enum rejection, component reset, the original Record handler, and Settings label/disabled edits while preserving its live selection and navigation state. The manager test opened the initially hidden addon panel before exercising the live channel.

Local verification used cached Firefox revision 1543 with its matching existing Playwright 1.63 runtime. The repository remains pinned to Playwright 1.65.1. Its configured Chromium launch could not run locally because the installed launcher lacked its browser binary; attempting the newer runner against the cached Firefox correctly failed protocol negotiation. The successful compatibility run used a temporary copy of the canonical spec with only the test-runner import redirected. No browser binaries or repository dependencies were replaced. Chromium-specific acceptance is not claimed by that local result.

The browser tests exposed and verified fixes for duplicate added-control wrapper styling and a Storybook build transformation of a dynamic external API import. The manager bridge now loads a local module whose official `storybook/preview-api` import is static; both manager selection and edit-mode switching were subsequently verified.

## Component surfaces and legacy layer frames

New edits on an opted-in Button, IconButton, Card, Badge or form control use an explicit `styleTarget: "component"` and its component descriptor. Visual styles such as padding, background, border, typography and control dimensions reach the real shared component through its typed `style` prop. Form-control styles address the actual input/select/switch/range; their associated label remains part of the semantic field. Margins, item order, flex-item sizing, grid placement and free-layout positioning stay on the layer frame. Percentage sizes establish a responsive frame and fill it with the control.

The inspector exposes **Style target** so the author can deliberately choose the actual component or its layer frame. Older v1 records with no styleTarget retain their original frame semantics unchanged. The extension is optional within v1; older clients reject its unknown field rather than silently applying it to a different element. Component-target imports require a recognized descriptor; switching an added instance to plain Text returns its styles to the frame. Resetting component props keeps any descriptor needed by component styles.

CSS handoff exports use explicit authored selectors for the component surface and a separate frame rule for external layout. Original component defaults and event handlers remain intact. Selection hierarchy and layout operations still refer to the stable semantic layer; a labelled field's layer bounds include its label as well as its control.

The fourth canonical Inspector browser case verifies actual Button padding, background and width, a scale-correct resize at 50%, a single undo/redo transaction, explicit target metadata, reset/import equality and the original Record action after returning to Preview. It passed locally in Firefox (8.0 s with the evidence capture). Three additional DOM tests cover the real control style target, preserved controlled Select state, legacy frame behavior and validated/exported selectors. All four Inspector workflows passed across the initial run and focused retries after concurrent browser-process failures; the hosted suite qualifies the exact release separately.

## Composition and runtime restoration

Portable v1 documents optionally include `composition: "product" | "workshop" | "custom"`. Product documents require a scene. Workshop documents resolve to the shared `CompositionWorkshop` and canonical `workshop/default` scene. Older Workshop records without the field retain their story-ID-based identity even if they carried the old default `record/ready` scene. The same composition resolver drives JSON/Target restore and TSX export. Custom stories require the original matching composition.

Workbench restores a document's scene, composition and appearance as one operation, using the destination surface's dimension limits. An explicit restore or Current/Lab/Targets boundary remounts only the application simulation; unchanged scene names do not retain source, settings or editor mutations from the previous workspace. Ordinary application callbacks and Preview/Edit within Lab do not remount it. A known live Recorder status is captured as its deterministic scenario before the boundary. This preserves a paused scene while keeping runtime sessions out of the portable schema.

## Consolidated authoring boundaries

The consolidation keeps version 1 and stable semantic IDs. Theme, accent, locale and added-component type require actual strings; arrays are not accepted through string coercion. Target metadata retains explicit intent, acceptance criteria, origin name and named approval; editing an approved snapshot creates proposed work without transferring approval.

An authored document includes the source mappings needed for edited instances and their ancestors. Initial source-free imports capture those mappings after restoring their own scene/composition/view. Runtime preview activity does not rewrite authored JSON, TSX, draft storage or named-save state. Explicit Studio appearance/size changes and the next meaningful edit capture their intended reproduction context and enter history.

Layer and application-window gestures commit once on release and preserve the original document on cancellation. Undo/redo cancels active pointer work before changing completed history. An unchanged property transaction does not create an Undo action. Selection follows containing-layout and style/class transform changes, including Fit, responsive panels and zoom.

PNG capture freezes its rendered clone synchronously before asynchronous resource embedding, including direct SVG/text scroll offsets and sticky positions. The saved Target bundle retains the exact authored JSON, repository-native TSX, actual PNG and handoff companion names. Native handoff links only inventoried source paths and preserves ordered CSS/token semantics.

[The complete reconciliation record](studio-consolidation-2026-12-01.md) identifies source inputs, original regressions, observed CI outcomes and the historical evidence manifest. These browser contracts do not establish native visual equivalence.
