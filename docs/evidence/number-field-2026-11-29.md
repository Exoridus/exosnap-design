# NumberField candidate qualification

**Four distinct browser workflows passed**, covering real Settings typing, a complete Editor numeric edit/Undo/Redo transaction, the unchanged Editor inspector workflow and the original Number Playground's Controls. Seventeen dedicated unit cases also passed. The implementation and native/browser boundaries are described in [NumberField's contract](../number-field.md).

## Browser scope

| Workflow                   | Observed result                                                                                                                                                                                                                                                                                                                                   |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Existing Editor inspector  | Passed in 5.8 s. Its canonical browser test is unchanged: fill Scale, click Undo, restore 100, and resize the inspector panel.                                                                                                                                                                                                                    |
| Settings bitrate           | Passed in 2.9 s. Clear 160 and type 96 without changing the canonical subtitle per character; commit once; reject 999; step to 112; navigate away and back with 112 retained. The Settings row has one visible Audio bitrate label.                                                                                                               |
| Editor numeric transaction | Passed in 3.5 s. A valid draft enables Undo; the click commits then restores 100 in one transaction. Redo restores 125, and a single Undo empties that history again. Fractional duration stepping advances by one frame and is undoable.                                                                                                         |
| Original Number Controls   | Passed in the focused retry in 10.1 s. Manager Controls update the live field, typed drafts update Controls only on commit, and steppers update the same canonical value. The browser measured a 36 px field, 30 px stepper column, 18 px stepper cells and 14 px input/suffix type. Suffix/error descriptions and readable disabled text passed. |

The first run completed three workflows successfully and exposed one real CSS problem in the fourth: the generic disabled-input rule reduced NumberField text to 40% opacity. Adding `opacity: 1` to the existing, more-specific NumberField disabled rule resolved it. The unchanged complete Controls case then passed on the rebuilt production bundle. No assertion or timeout was weakened.

The [manifest](number-field-2026-11-29.json) contains both tested source/bundle snapshots. Comparing all 24 recorded relevant source hashes shows that **only `src/components/number-field.css` changed between those two browser runs**, by that opacity declaration. This evidence records an initial 3-pass/1-failure run and a corrected 1-pass retry; it does not imply that all four workflows were rerun after the CSS declaration.

## Regression evidence

The original per-character behavior was observed failing before implementation: clearing 160 produced 32, and typing 96 produced 512. Fifteen focused cases failed before the draft adapter was introduced. The separate Editor pending-Undo and invalid-spinbutton-metadata cases also failed before their corresponding fixes. The full unit run during implementation passed 190 cases across 26 files; all 17 dedicated NumberField cases passed again after the label compatibility correction.

A single old-build browser diagnostic also confirmed two visible Audio bitrate labels. The new component's semantic label had bypassed the Settings stylesheet's established direct-span rule. Retaining that span around the label preserves both the semantic association and the Settings row's single visible label; the subsequent canonical Settings workflow verified the correction.

## Recorded candidate

The preceding published release is `3596068f4a62a06f941479adac32ff77b0ff8a67`. The final local build explicitly records `sourceCommit: e623fbf77b11231150eedf5bf9f1e4bc14d047da` and `sourceDirty: true`, built at `2026-11-29T07:45:42.598Z`. These build-info values are preserved exactly. The build preceded later Git alignment, so the local source identifier must not be relabelled as a clean public revision.

Final relevant source/bundle snapshot SHA-256: `7f702c8f5b1030c66f98ca0e84ef2502298dd0d92269ebde44a13cc056c456a7`. The initial browser snapshot is `efe08cbf2b687935de5b705bf5a9efa085a722cf10b222a9092755ff53891001`. Both snapshots retain the actual production `build-info.json` and built-asset hashes.

Local execution used the available Firefox build 1543 and its matching Playwright 1.63.0 runner. The canonical project dependency remains 1.65.1. Temporary test copies changed only their runner import, and reversing that substitution reproduces the canonical specs byte for byte.

## Reviewed capture

![Enabled NumberField in the original light-theme Playground](number-field-light-2026-11-29-candidate.png)

This 1166 × 61 crop is the original Number Playground's live component, with light appearance, aqua accent and English labels. It shows the enabled, focused field after incrementing 96 to 112, including the suffix and separate plus/minus targets. Disabled and error behavior were asserted separately after this capture. The image SHA-256 is `ab2300a91abb9417307be6289b876b9b25cf8bf046ab3af515632176040f1a50`.

## Remaining boundary

The native baseline remains ExoSnap 0.11.0 at `69a17774178de752f59305330ba05a3a8ec08a8a`. Locale-specific number formatting, configured decimal-place validation, reset menus, press-and-hold repetition, editable/read-only mode, exact hover interpolation and tooltip timing remain outside this adapter. Browser text/device-scale rendering is distinct from Qt. These results establish the listed interactions and measured CSS geometry, not native pixel equivalence, media-engine equivalence or human visual acceptance.
