# Editor follow-up candidate evidence

These captures show the local follow-up to the first published release, `f94632c1275e6cc16cdc9ab40e9e7c299a2aa48b`. They identify the rendered candidate through source and built-asset hashes; they are **not an exact published-revision acceptance claim**. The separate `public-editor-f94632c.jpg` records the first public release.

The native authority remains ExoSnap 0.11.0 at `69a17774178de752f59305330ba05a3a8ec08a8a`, particularly `EditTimeline.qml`, `EditInspector.qml`, `EditSidePanel.qml` and the two source-backed scenario recipes. No native screenshot has been altered to create this evidence.

## Captures

| Capture                                                                               | Observed geometry and state                                                                                                                |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [Crossfade popup, dark](editor-crossfade-popup-dark-1280x800-candidate.png)           | 1280 × 800 application; 300 × 472 popup centered in the whole window; 0.8-second linked transition; duration field focused.                |
| [Selected transition, light](editor-transition-selected-light-1280x800-candidate.png) | 1280 × 800 application; 300px Details panel with editable timing and curve; selected transition and its curve are visible in the timeline. |

[The JSON manifest](editor-followup-2026-11-29.json) contains image hashes, capture timestamps, source hashes, built JavaScript/CSS hashes, measured geometry and browser runtime provenance. All paths in that manifest are repository-relative. Each capture recorded zero uncaught page errors.

![Crossfade popup in dark appearance](editor-crossfade-popup-dark-1280x800-candidate.png)

![Selected transition in light appearance](editor-transition-selected-light-1280x800-candidate.png)

## Behavior verified

The Editor's 30 unit and React interaction tests passed. They cover timeline bounds, linked edits, source continuity, single-transaction undo, history branching, locked tracks, export cancellation, controlled session state, bounded junction edits, no-op commits, orphan cleanup, curve envelopes and explicit transition presets.

All seven workflows in `tests/editor.spec.ts` passed against the combined production build in Firefox:

1. Linked split and undo/redo.
2. Real pointer movement and trimming, each restored by one undo action.
3. Compatible multi-selection controls, single-clip inspector properties and panel resizing.
4. Export configuration, progress and cancellation.
5. Native 96px narrow labels, an actionable track menu, and full-height timelines at narrow and wide sizes.
6. A real crossfade popup: duration, curve and bias edits; hard-cut conversion; overlap removal; undo.
7. Timeline and undo history retained across Settings → Editor navigation, with export progress continuing while away.

The complete run passed 7/7 in 45.8 seconds. After the final whole-window centering adjustment, the affected crossfade workflow passed again in a focused run, including explicit 300px width and window-center assertions. The final captures above were taken after that correction. TypeScript compilation, scoped ESLint and whitespace checks passed.

The local browser run used a compatible cached Firefox build with Playwright 1.63.0. The canonical project stays on Playwright 1.65.1; a temporary copy changed only the runner import. This evidence does not imply that the compatibility runner is a project dependency.

## Scope and remaining differences

The two newly supported local presets are exactly `edit-crossfade-popup` and `edit-transition-selected`. The reducer supports linked overlap creation, source-bound duration/start/end/cut changes, Linear/Smooth/Bias curves, bounded bias, Equal Gain/Equal Power audio weights, conversion to a hard cut, overlap removal and undo/redo. Structural clip edits remove invalid junctions, and undo restores them. Synthetic source-relative preview frames use the transition envelope.

This remains a deterministic simulation: it records, decodes and encodes no media. Timing retains the existing 30fps model and `mm:ss.mmm` fields rather than the native capture's 60fps SMPTE display. Curve formulas illustrate the behavior and do not validate the native media engine. The selected-junction Details panel still fills the stage height with scrollable controls, while the native recipe contracts it to compact junction content. The shared modal supplies an explicit Close button that the native popup capture omits.

The captures support a qualitative geometry and interaction review. They are not a pixel-equivalence result, human acceptance, or a WebGPU visual-parity claim. The scenario ledger therefore retains visual fidelity as unqualified.
