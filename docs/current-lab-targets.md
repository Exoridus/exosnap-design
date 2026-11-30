# Current, Lab and Targets

The standalone studio and Storybook use the same Workbench, semantic layers, shared product components, persistence and export code. There is no server or sign-in requirement.

## Three workspaces

**Current** is the interactive released-product composition. Its design context has no instance overrides, additions or token overrides. Loading the page reads the availability of saved work but does not apply a Lab draft or its appearance to Current. The user can operate recording, Editor, Settings and the auxiliary simulations normally. The standalone surface and scenario selectors use the same product composition catalog as exported designs.

**Open in Lab** starts a temporary design from the current surface, scenario and appearance. If a temporary draft exists, the action says **Reopen Lab draft**. **New from Current** starts a fresh temporary copy of the visible Current composition; Undo can restore the previous temporary draft. Lab's Preview retains its authored design and enables normal application interaction; Edit design selects and edits semantic layers. The Current tab restores the appearance and surface that were active when the user left Current and suppresses all design changes immediately.

Lab autosaves its validated document after 450 ms without changes. **Save experiment** stores a named copy separately. **Duplicate draft** makes a temporary named copy; **Reset all design changes** is undoable and removes overrides, additions and custom tokens. **Discard draft** deletes only that story's temporary draft, returns to Current and retains named experiments and Targets. Autosave availability is reported honestly if browser storage fails.

**Save as Target** stores a separate complete snapshot under its current name. The Targets tab previews that snapshot and restores its surface, scenario, appearance and dimensions. Later Lab changes do not alter it. **Open target in Lab** opens a copy for further edits. Saving the same story/name replaces that named Target; a different name creates another destination. Delete target removes only that saved Target. Each device/origin holds up to 50 named experiments and 50 Targets.

Application reducer state is separate from design documents. A design remembers the deterministic scenario and the currently open surface. Known live Recorder states map to their corresponding scenario, so a paused recording restores the paused fixture. It does not store an arbitrary recording clock, timeline edits, open transient menus, focused text drafts, playback clocks, notification history or media data. Switching between Current, Lab and Targets, or explicitly opening a saved document, starts a fresh instance of its configured simulation even when the surface and scenario have the same names. This prevents a source choice, Settings change or Editor session in Lab from leaking into Current or another Target. Preview and Edit design within the same Lab workspace retain the existing simulation. A live paused Current seeds the paused fixture when opened in Lab; it does not fall back to the original ready story arguments.

## Portable document

The version-1 document retains its existing style, token, component-prop and addition contracts. Optional fields extend the same strictly validated format:

| Field            | Meaning                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| `composition`    | `product`, `workshop` or `custom`; selects the shared composition independently of the original story |
| `scene`          | Explicit `{ surface, scenario }` for the visible product composition                                  |
| `sources`        | Semantic ID to name, source path, parent ID and component descriptor, collected from registrations    |
| `originBaseline` | Earlier native source revision retained after the author explicitly chooses migration                 |

New documents use native baseline `cee33654a26bb10e3ad020e62f75e2c4756d337b`. The parser intentionally recognizes earlier `69a17774178de752f59305330ba05a3a8ec08a8a` documents without relabelling them. Current opens without migration notices. Explicitly opening an earlier design presents **Update & open** before its overrides can be applied to current components; Cancel leaves the stored draft intact. Choosing migration records the original revision, clears old source mappings and recollects mappings from the current implementation. Migration preserves authored changes but does not assert visual equivalence: the author reviews the result in Lab.

Exports and saves automatically include composition, scene, appearance, logical width/height, baseline and source mappings. Restore applies the destination scene and dimensions together; a Countdown saved at 860 × 500 remains that size when opened from the main application or its Storybook story. JSON is the full portable handoff. Share links retain the existing 16,000-character encoded limit; larger designs use JSON. The standalone application can import a product document from another Storybook product story because the shared catalog reconstructs its explicit scene. Workshop documents restore the real shared CompositionWorkshop, including older documents identified by the Workshop story ID. Their canonical scene is `workshop/default`. An explicit composition discriminator takes precedence after navigating an imported Workshop design to a product surface. Other custom compositions still need their matching story; unsupported cross-story imports are rejected with guidance.

## PNG export

**Export PNG** captures the currently rendered application viewport. **Component PNG** captures the selected semantic component. **Copy PNG** attempts the browser clipboard and downloads the completed PNG if the clipboard is unavailable or denied.

Capture clones the actual DOM and its computed styles, embeds same-origin images and fonts, preserves current form values, scroll positions, generated content and SVG definitions, then rasterizes that snapshot in the browser. It exports one pixel per logical CSS pixel regardless of Fit/50%/75%/100%/125% presentation scale. The inspector, tree, selection outlines, resize handles, comparison reference and other studio controls are outside the application capture. Application controls, the selected appearance and the visible simulation state remain in the image.

The capture uses SVG foreignObject and canvas. It is intended for the project's DOM/SVG application surfaces in current Chromium. It does not claim capture of cross-origin media, browser-native popup menus, operating-system windows, real recording video or inaccessible external assets. An unsupported resource or encoder reports an export error rather than silently delivering a mock screenshot. Surfaces above 8192 pixels on either side are rejected.

## TSX export and reconstruction

**Export TSX** emits a readable module intended for `src/targets/`. It imports the real shared `ScenarioComposition` (or `CompositionWorkshop` for that Lab story) and the new `DesignReplay` wrapper, then includes a readable typed document with all configuration. Import the module's default component into a Storybook story or a route. `DesignReplay` applies the validated overrides and tokens to existing `Editable` instances; original component defaults, controlled state and event handlers continue to come from the shared implementation.

The export is a repository-native composition plus reproducible configuration. It does not reverse engineer arbitrary React source from DOM positions. For an unregistered custom story, the generated wrapper explicitly accepts the original composition as `children`. Exports never reconstruct private application state or invent missing source mappings.

The reconstruction unit test compiles the actual exported TSX with TypeScript, loads its shared modules, renders it, verifies styled text and dimensions, and operates the original Record/Pause handler. The PNG and Target browser tests validate the resulting downloaded PNG dimensions and pixels and restore a Target after reloading the application.

## Bounded editing additions

Typography includes white space, wrapping, word-break and text-overflow controls. **Paste CSS declarations** accepts only existing allowlisted properties and safe values and applies the entire group as one undoable edit. URL-bearing declarations, selectors, at-rules and executable content remain rejected.

Added components can move between metadata-declared containers using **Move to container** or a layer-tree drop. Added Cards keep their descendants and stable identities; cycles and moves into descendants are blocked. Reparenting removes stale absolute coordinates and order. Duplicate clones an entire added branch with fresh stable IDs and copied overrides. Native application layers retain their application-owned parents and existing event/state ownership; their supported sibling reorder and layout/style editing remain available.
