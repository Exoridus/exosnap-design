# Architecture

## Decision

Storybook is the public entry point and component workbench. Its official globals and manager APIs configure theme, accent, locale, viewport, scale, editing and reference comparison. A shared React studio decorator hosts the desktop window and visual editing UI; the same contracts work for all compositions.

Native product components are reimplemented as accessible, composable React components with CSS custom properties. Structured tokens retain source provenance. Application reducers simulate recording, timeline operations and auxiliary workflows without recording or processing real media.

Editable components opt into a typed metadata contract with stable semantic IDs, QML paths and permitted properties. Experiments store token and instance overrides separately from application state. Direct manipulation changes width, height, flex/grid ordering and spacing; absolute positioning is restricted to explicit free-layout containers.

Versioned JSON is the portable authoring format. IndexedDB stores named experiments and autosaved drafts. Import validation rejects incompatible versions, dangerous properties and malformed values before changing the live document. Exports include source-oriented change summaries. Static hosting does not write repository files.

## Boundaries

- `src/tokens`, `src/foundations`, `src/locales`: shared appearance and language.
- `src/components`: semantic primitives and component stories.
- `src/mocks`: deterministic application state and operations.
- `src/windows`, `src/workflows`: native compositions and scenarios.
- `src/inspector`, `src/addons`: editing contracts, persistence and Storybook integration.
- `src/reference`, `references`: sanitized provenance, coverage and comparison.
- `tests`: unit, interaction and browser workflows.

## Review focus

Critical checks: malformed imported overrides; stable IDs across reordering; undo as one action per drag; preview interactions unaffected by editing overlays; equivalent reload/export/import results; project-base URLs and assets; no false fidelity claims.
