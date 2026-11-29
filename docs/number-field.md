# NumberField draft and commit contract

The reusable `NumberField` separates its focused text draft from its controlled numeric value. This fixes the former per-character clamping problem: clearing an Audio bitrate of 160 no longer writes the minimum of 32, and typing 96 no longer appends to that replacement value and reaches 512.

The native authority is [ExoNumberField.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/ExoNumberField.qml), pinned to released ExoSnap 0.11.0 at `cee33654a26bb10e3ad020e62f75e2c4756d337b`. The browser adapter adopts its finite, bounded parsing policy, Unicode minus normalization, committed-value distinction, stacked steppers, suffix and validation presentation. It remains a partial counterpart.

The [released-baseline reconciliation](../references/product-baseline.json) checked this QML against the imported source; ExoNumberField.qml is unchanged. Historical captures and dated verification evidence retain their original provenance.

## Value ownership

| Action                                            | Result                                                                                                                                                                        |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Focus and type                                    | The field keeps a local string. The application receives no numeric change per character.                                                                                     |
| Enter or blur                                     | A valid, changed number invokes `onChange` once. The input then displays the controlled canonical value, including any normalization performed by its parent.                 |
| Empty, incomplete, malformed or out-of-range edit | Finishing the edit restores the latest canonical value without a change callback. Empty text is never interpreted as zero.                                                    |
| Escape                                            | Cancels the draft and shows the latest canonical value. It does not propagate into an enclosing Editor/modal action.                                                          |
| External value update while a draft is focused    | Preserves the visible draft. An untouched focus snapshot never writes over the newer value on blur.                                                                           |
| Pointer step or Up/Down                           | Uses the valid draft when available, otherwise the canonical value, and commits one bounded increment. Pointer-down alone does not edit; releasing outside cancels the press. |
| Home/End                                          | Commits the finite minimum/maximum when supplied. Modified text-editing key combinations are left to the browser.                                                             |

The controlled API retains `value`, `onChange`, optional `min`, `max`, `step`, `label`, `suffix`, `disabled` and the input's `style`. `errorText` adds the source-style validation description and frame. The application-only `onDraftChange` callback reports a valid changed draft; it is not part of portable design props or persisted experiments.

Editor uses that pending signal only to make Undo available while a numeric draft is valid. Clicking Undo first blurs the field, committing the edit, and then runs the existing document Undo action. One complete typed value therefore makes one history entry. The document reducer and history model are unchanged.

The real input still matches the authoring selector `> .exo-number-field > div > input`. Styling continues to reach that input, and existing controlled values and handlers remain application-owned. The established direct label span is retained around its semantic label so Settings can suppress the redundant internal label beside its existing row label.

## Geometry and accessibility

The field has a 36 px control height, an 8 px corner radius and one 30 px column containing the two 18 px stepper cells. The input and suffix use the native 14 px body size. The source's 12 px plus/minus glyphs are drawn through the shared original-asset Icon component. Disabled text stays readable with the secondary text role while the stepper glyphs become dim. Suffix text and a 16 px validation mark fit inside the control without adding an error line below it.

The editable element is a text input with semantic `spinbutton` role, its visible label, numeric value and finite bounds. This permits incomplete or invalid drafts without a browser number input silently removing their contents. Invalid drafts expose `aria-invalid`; nonnumeric drafts retain the canonical numeric metadata and provide their visible text through `aria-valuetext`. The suffix or explicit error becomes the accessible description. Only the text field is in the ordinary Tab sequence; the named Increase/Decrease buttons are accessible actions, with equivalent keyboard steps. These interaction rules follow the [WAI-ARIA spinbutton pattern](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/).

## Explicit native/browser differences

The parser accepts standard decimal notation with a dot, optional sign and the native Unicode minus normalization. Locale-specific commas, grouping separators and scientific notation are not accepted. The adapter retains existing fractional callers rather than enforcing the QML default of zero decimal places. It does not expose QML's configured decimal-place validator or localized fixed-decimal formatting. Step arithmetic rounds to at most twelve fractional places to avoid binary drift; media-frame quantization remains the Editor reducer's responsibility.

Native reset menus, editable/read-only mode, press-and-hold repetition, exact hover-tint interpolation and the 200 ms validation tooltip behavior are not reproduced. Steppers use the shared hover surface role and validation uses a browser title. Preferred implicit width, Qt text measurement and device-scale rendering remain distinct. These limits are not changed by successful interaction tests.

## Qualification

Seventeen dedicated unit cases cover the reproduced typing failure, Enter/blur commits, invalid-range rollback, external updates and cancellation, Unicode minus, fractional stepping and finite bounds, pointer cancellation, disabled/error descriptions, pending-draft signaling, invalid spinbutton metadata and a complete Editor Undo/Redo transaction. The failing assertions were observed before the corresponding fixes. The integrated unit run passed 190 cases across 26 files, and TypeScript plus scoped lint/format checks passed at this source checkpoint.

The canonical browser additions are in `tests/number-field.spec.ts`: real Settings bitrate entry and retention, Editor scale Undo/Redo plus fractional duration steps, and the original Number Playground's Controls synchronization and geometry. Those three workflows and the unchanged existing Editor inspector workflow passed across an initial three-pass run and a focused Controls retry after correcting disabled-text opacity. The [browser evidence and manifest](evidence/number-field-2026-11-29.md) record the exact scope, regression observations, both tested snapshots and reviewed candidate capture.
