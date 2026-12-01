# Current, Lab and Targets

The standalone studio and Storybook use the same Workbench, semantic layers, shared product components, persistence and export code. There is no server or sign-in requirement.

## Three workspaces

**Current** is the interactive released-product composition. Its design context has no instance overrides, additions or token overrides. Loading the page reads the availability of saved work but does not apply a Lab draft or its appearance to Current. The user can operate recording, Editor, Settings and the auxiliary simulations normally. The standalone surface and scenario selectors use the same product composition catalog as exported designs.

**Lab** owns an independent temporary document. **Open in Lab** starts it from the current surface, scenario and appearance when no draft exists. If temporary work already exists, the action says **Reopen Lab draft**. Returning through the Lab tab restores that draft, including after visiting Targets. **New from Current** starts a fresh temporary copy of the visible Current composition; Undo can restore the previous temporary draft. Lab's Preview retains its authored design and enables normal application interaction; Edit design selects and edits semantic layers. The Current tab restores the appearance and surface that were active when the user left Current and suppresses all design changes immediately.

**Save as Target** stores a separate snapshot of the authored changes and the currently visible reproduction context. The Targets tab previews that snapshot and restores its surface, scenario, appearance and dimensions. Later Lab changes and Target preview interactions do not rewrite it. Every Target save creates a new uniquely named snapshot: saving “Recorder” again creates “Recorder (2)” rather than replacing the earlier Target. **Open target in Lab** explicitly opens a proposed copy for further edits; merely returning through the Lab tab leaves the independent draft intact. **Delete target** removes only that saved Target.

New Targets start as **Proposed**. The Target **Status** control explicitly changes a saved Target to **Approved** or back to Proposed; that action changes review metadata only. Older Targets without status metadata are treated as Proposed. Copying an approved Target into Lab, making another authored edit or migrating an older baseline requires a new proposal. Approval records design intent and never advances Current, implements native code or establishes visual acceptance.

## Lab controls and local saving

The single contextual toolbar contains workspace navigation, View and Export. In Lab it also contains Preview/Edit design and Undo/Redo. Collapse Layers or Inspector with its panel control, and restore it from **View → Layers panel / Inspector panel**. Selection and authored changes survive panel collapse. Narrow layouts show one editing panel at a time; selecting a layer opens Inspector. Panel visibility is workspace presentation, not portable design state.

Naming, **Save experiment**, **Save as Target**, **Duplicate draft**, **Discard draft** and named-experiment opening live in Layers. When Layers is hidden, the contextual **Experiment** menu provides the same actions. **Source & hierarchy** in Inspector discloses the selected instance's semantic ID, containing layers and source mapping without permanently occupying the property panel.

Lab autosaves its validated document after 450 ms without changes, once its saved draft has been read and no layer gesture is in progress. Canvas editing waits for the initial read. **Save experiment** stores a named copy separately; saving the same story/name updates that named experiment. **Duplicate draft** makes a uniquely named temporary copy. **Reset all design changes** is undoable and removes overrides, additions and custom tokens. **Discard draft** explicitly deletes only that story's temporary draft, returns to Current and retains named experiments and Targets.

The toolbar distinguishes a draft autosave from a named save and reports specific failures. Each device/origin holds up to 50 named experiments and 50 Targets. A new save at capacity is refused without evicting older work; an existing readable named experiment can still be updated. Unreadable saved collection entries are retained rather than silently removed.

### Recover a saved draft

A failed, malformed, unsupported or unavailable-composition draft read preserves the original stored value and pauses draft autosave. Opening Lab before a delayed read finishes does not substitute a blank draft for the arriving document. Recovery stays in Lab; Current remains available.

The recovery notice offers **Retry saved draft**, **Download saved draft** and **Replace saved draft**. Retry reads the saved value again. Download retrieves its original stored data without applying or migrating it. Replace explicitly writes the current Lab document over the protected draft. You can also save a named experiment or Target separately while draft autosave remains paused. A failed replacement leaves the original protected.

## Simulation and authored state

Application reducer state is separate from design documents. Operating Preview, navigating within the product or choosing another product surface/scenario changes the visible simulation without rewriting the Lab document or adding design undo steps. The next meaningful authored edit captures that visible composition, appearance, dimensions and registered source mappings. Explicit appearance or logical-size changes in **Studio View** are undoable design edits in Lab; application Settings callbacks remain simulation changes. Fit/percentage zoom and panel visibility affect presentation only.

**Save as Target** deliberately captures the current reproducible scene. In contrast, JSON, TSX, share links and Native handoff export Lab's authored document or the selected Target's saved snapshot; later runtime navigation does not merge a different scene or new source registrations into those exports. Current exports describe its current baseline composition. A known live Recorder state can become its corresponding deterministic fixture when starting Lab, making an authored edit or saving a new Target, so a paused recording can be reproduced as the paused scenario.

Documents do not store arbitrary recording clocks, timeline edits, open transient menus, focused text drafts, playback clocks, notification history or media data. Switching between Current, Lab and Targets, or explicitly opening a saved document, starts a fresh instance of its configured simulation even when surface and scenario names match. Preview and Edit design within the same Lab workspace retain the existing simulation.

## Portable document

The version-1 document retains its existing style, token, component-prop and addition contracts. Optional fields extend the same strictly validated format:

| Field            | Meaning                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| `composition`    | `product`, `workshop` or `custom`; selects the shared composition independently of the original story |
| `scene`          | Explicit `{ surface, scenario }` for the saved reproduction context                                   |
| `sources`        | Semantic ID to name, source path, parent ID and component descriptor, captured from registrations     |
| `originBaseline` | Earlier native source revision retained after the author explicitly chooses migration                 |
| `target`         | Optional `{ status: "proposed" \| "approved" }`; absence is interpreted as Proposed                   |

New documents use native baseline `cee33654a26bb10e3ad020e62f75e2c4756d337b`. The parser intentionally recognizes earlier `69a17774178de752f59305330ba05a3a8ec08a8a` documents without relabelling them. Current opens without migration notices. Explicitly opening an earlier design presents **Update & open** before its overrides can be applied to current components; Cancel leaves the stored draft intact. Choosing migration records the original revision, clears old source mappings for recollection from the current implementation and resets any Target status to Proposed. Migration preserves authored changes but does not assert visual equivalence: the author reviews the result in Lab.

Portable saves and exports include composition, scene, appearance, logical width/height, baseline and source mappings from their recorded document. Restore applies the destination scene and dimensions together; a Countdown saved at 860 × 500 remains that size when opened from the main application or its Storybook story. JSON is the full portable handoff. Share links retain the existing 16,000-character encoded limit; larger designs use JSON. The standalone application can import a product document from another Storybook product story because the shared catalog reconstructs its explicit scene. Workshop documents restore the real shared CompositionWorkshop, including older documents identified by the Workshop story ID. Their canonical scene is `workshop/default`. An explicit composition discriminator takes precedence when a later authored edit records a product surface. Other custom compositions still need their matching story; unsupported cross-story imports are rejected with guidance.

**Export → Import** opens a modal with the JSON field focused. Paste a document and choose **Apply import**, or select a JSON file. Validation completes before application; an invalid document reports an error without replacing the open design. Tab stays within the modal. Cancel, Escape or the backdrop closes it and restores focus. A valid import opens in Lab and still follows the protected-draft and legacy-baseline rules above.

## PNG export

**Export PNG** captures the currently rendered application viewport. **Component PNG** captures the selected semantic component. **Copy PNG** attempts the browser clipboard and downloads the completed PNG if the clipboard is unavailable or denied. PNG represents the live view: reopen the saved Target before capturing an image intended to match its recorded scene.

Capture clones the actual DOM and its computed styles, embeds same-origin images and fonts, preserves current form values, scroll positions, generated content and SVG definitions, then rasterizes that snapshot in the browser. It exports one pixel per logical CSS pixel regardless of Fit/50%/75%/100%/125% presentation scale. The inspector, tree, selection outlines, resize handles, comparison reference and other studio controls are outside the application capture. Application controls, the selected appearance and the visible simulation state remain in the image.

Selected elements can be captured outside a clipped parent. Root positioning is normalized in both physical and logical CSS coordinates, measured padding/border are counted once, and direct SVG/text children retain their scroll offsets. The focused export fixtures inspect actual downloaded PNG pixels, including the original Hanken Grotesk, IBM Plex Mono and glyph asset.

The capture uses SVG foreignObject and canvas. It is intended for the project's DOM/SVG application surfaces in current Chromium. It does not claim capture of cross-origin media, browser-native popup menus, operating-system windows, real recording video or inaccessible external assets. An unsupported resource or encoder reports an export error rather than silently delivering a mock screenshot. Surfaces above 8192 pixels on either side are rejected.

## TSX export and reconstruction

**Export TSX** emits a readable module intended for `src/targets/`. It imports the real shared `ScenarioComposition` (or `CompositionWorkshop` for that Lab story) and `DesignReplay`, then includes a readable typed document with all configuration. Import the module's default component into a Storybook story or a route in this repository, with its locked dependencies, global CSS, original fonts and assets. `DesignReplay` applies the validated overrides and tokens to existing `Editable` instances; original component defaults, controlled state and event handlers continue to come from the shared implementation.

The export is a repository-native composition plus reproducible configuration. It does not reverse engineer arbitrary React source from DOM positions. For an unregistered custom story, the generated wrapper explicitly accepts the original composition as `children`. Exports never reconstruct private application state or invent missing source mappings.

The semantic compilation test checks actual emitted product, Workshop and custom modules through `typescript.createProgram`, the real repository configuration and real import resolution. Product and Workshop documents are shared with the rendered-replay cases, which verify styled text, dimensions, the original Record/Pause handler and Workshop progress behavior. Recorded source hashes tie the emitted files to their verification.

## Native handoff

**Export → Native handoff** downloads `<name>-handoff.md` from the same recorded document used by JSON/TSX. It contains Target status, baseline/provenance, reproduction settings, source-scoped authored changes, explicit unmapped additions and links to known native paths at the saved revision. Meaningful CSS declaration order and token-alias precedence are preserved. The handoff lists matching JSON, TSX and optional application-PNG filenames; download those separately when useful.

Use the handoff with [the native QML guide](qml-handoff.md) to implement the intended change in the existing native composition. It supplies no automatic React-to-QML conversion, native execution or private runtime state. An Approved Target still requires native implementation and equivalent behavior/capture review before Current's baseline changes.

## Bounded editing additions

Typography includes white space, wrapping, word-break and text-overflow controls. **Paste CSS declarations** accepts only existing allowlisted properties and safe values and applies the entire group as one undoable edit. URL-bearing declarations, selectors, at-rules and executable content remain rejected.

Added components can move between metadata-declared containers using **Move to container** or a layer-tree drop. Added Cards keep their descendants and stable identities; cycles and moves into descendants are blocked. Reparenting removes stale absolute coordinates and order. Duplicate clones an entire added branch with fresh stable IDs and copied overrides. Native application layers retain their application-owned parents and existing event/state ownership; their supported sibling reorder and layout/style editing remain available.

A completed layer move/resize is one undo transaction. Escape, pointer cancellation or lost pointer capture rolls that gesture back and restores its prior redo branch; intermediate gesture values are not autosaved. Escape outside an active gesture clears selection. Text-field editing retains its normal keyboard shortcuts, while canvas/tree arrow and delete shortcuts apply to the selected layer.

## 2026-12-01 evidence

[Export qualification fixtures](evidence/studio-qualification-2026-12-01/exports/README.md) include actual PNGs, generated TSX, semantic/runtime verification and a synthetic handoff example. They document focused checks, not final qualification of the complete branch or native Qt visual equivalence. Repository-wide results belong to the Studio qualification record for the reviewed candidate.
