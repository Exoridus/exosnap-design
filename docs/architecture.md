# Architecture

## Decision

Storybook is the public entry point and component workbench. Its official globals and manager APIs configure theme, accent, locale, viewport, scale, editing and reference comparison. A shared React studio decorator hosts the desktop window and visual editing UI; the same contracts work for all compositions.

Native product components are reimplemented as accessible, composable React components with CSS custom properties. Structured tokens retain source provenance. Application reducers simulate recording, timeline operations and auxiliary workflows without recording or processing real media.

Editable components opt into a typed metadata contract with stable semantic IDs, QML paths and permitted properties. Experiments store token and instance overrides separately from application state. Direct manipulation changes width, height, flex/grid ordering and spacing; absolute positioning is restricted to explicit free-layout containers.

Versioned JSON is the portable authoring format. IndexedDB stores named experiments, autosaved drafts and separately selected Targets. Import validation rejects incompatible versions, dangerous properties and malformed values before changing the live document. Exports include baseline, source mappings, scene and appearance automatically. `DesignReplay` renders the same validated document through shared components; PNG captures actual browser DOM/SVG. Static hosting does not write repository files. See [Current / Lab / Targets](current-lab-targets.md).

## Boundaries

The application shell owns Recorder and Editor reducers and the Settings session snapshot. Surface navigation retains their principal application state, undo history and progress timers. Selecting a different Story/preset initializes a simulation. Workspace restoration is an explicit boundary: a Target restores its deterministic scene, not arbitrary live runtime history. Design drafts are independent; reloading restores visual modifications and scene configuration, not an in-progress recording or media project. Active recording configuration is a snapshot; Settings can separately edit the next recording while preserving that active snapshot.

The shell also owns a pure notification reducer. Native replacement keys and explicit read/dismiss transitions retain history across surface navigation. A completed recording adds one local Saved event; its offered action routes to the existing Editor session. Source-confidence readouts derive from the Recorder's actual fixture state without inventing device-specific telemetry. Notification history is session state, separate from persisted design experiments. See [notifications.md](notifications.md) for the event contract and browser/native boundaries.

An explicit diagnostic-ledger reducer retains synthetic warning evidence and expansion across navigation. Current/stopped ordering and active/settled transitions stay in the model; reusable `LedgerCard` consumes caller-formatted fragments and emits entry/fix/time identities. The shell routes these to the existing Logs, Audio settings and Editor sessions. Assisted navigation never silently marks an issue repaired. See [ledger-card.md](ledger-card.md).

`NumberField` owns only its focused text draft. The caller owns the committed number and receives one `onChange` per completed valid edit. Its nonportable pending-draft signal lets the Editor enable Undo before blur commits that edit; pointer/keyboard stepping still produces bounded numeric changes. Keep this lifecycle separate from the immediate controlled `TextField` contract and from persisted design overrides. See [number-field.md](number-field.md).

Timeline selection changes during pointer-down, before the browser's ordinary blur. The Editor therefore finishes its own focused NumberField synchronously before SELECT or CLEAR, then reads the newly committed document when constructing drag/trim geometry. Child identity includes the clip or complete audio target set; stable design-layer IDs remain unchanged. A completed draft and the following gesture are distinct undo transactions. Keep this boundary in the Editor rather than capturing stale application callbacks inside the reusable field.

`Editable.component` opts a single shared React child into an allowlisted property contract. The inspector clones that existing child with validated presentation props, retaining its controlled value/checked state, event handlers and ref. Stable instance IDs and source metadata travel with exported changes. Original component defaults remain in the source implementation.

- `src/tokens`, `src/foundations`, `src/locales`: shared appearance and language.
- `src/components`: semantic primitives and component stories.
- `src/mocks`: deterministic application state and operations.
- `src/windows`, `src/workflows`: native compositions and scenarios.
- `src/inspector`, `src/addons`: editing contracts, persistence and Storybook integration.
- `src/reference`, `references`: sanitized provenance, coverage and comparison.
- `tests`: unit, interaction and browser workflows.

## Review focus

Critical checks: malformed imported overrides; stable IDs across reordering; undo as one action per drag; preview interactions unaffected by editing overlays; equivalent reload/export/import results; project-base URLs and assets; no false fidelity claims.
