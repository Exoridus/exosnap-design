# NumberField ownership and height follow-up

The review follow-up passes **15 of 15 canonical browser workflows** on one rebuilt production bundle. It fixes ownership of a pending Editor number draft before timeline selection changes, and preserves the existing input-height style contract. The [earlier NumberField candidate evidence](number-field-2026-11-29.md) remains intact; this report records the later correction separately.

## Tested snapshot

| Identifier                    | Recorded value                                                     |
| ----------------------------- | ------------------------------------------------------------------ |
| Build source revision         | `629cb320116099a2bee299f070061ca790f91eb0`                         |
| Build source dirty            | `true`                                                             |
| Build timestamp               | `2026-11-29T08:10:20.917Z`                                         |
| Complete bundle index SHA-256 | `aed6a50d58f825f629b29506af37fddc33a958eded0b21ea8d754990d485340a` |
| Snapshot SHA-256              | `06b7465c1ec25e031a5f2e3679ed55b4fb0e43fa6541bc05e9b5af6edf4503dd` |
| Native authority              | ExoSnap 0.11.0, `69a17774178de752f59305330ba05a3a8ec08a8a`         |

These are the identifiers emitted by the tested working-tree build. They are not reinterpreted as a clean development or public commit after Git alignment. The [manifest](number-field-review-followup-2026-11-29.json) contains the complete 280-file bundle index, relevant source hashes, canonical test hashes and individual results. Source files and built files were unchanged throughout the browser run.

## Editor owns the transaction boundary

Timeline clip bodies, trim handles and empty lanes change selection during pointer-down, before the browser's normal blur. Previously, a reused field could commit its draft through the newly selected clip's callback; removing the field during selection could also discard a valid draft. The independent review reproduced both paths, including wrong-owner audio gain and duration edits.

The Editor now finishes only its own focused NumberField before those early selection actions. It reads the resulting document synchronously and initializes a move or trim from the refreshed clip and timeline metrics. Transform and timing fields have per-target child keys; a batch audio gain field's key includes its complete target set. Stable Editable IDs, Inspector selectors and generic NumberField callback ownership remain unchanged. A field's own stepper pointer interaction does not enter this boundary.

Eleven real-Editor unit cases cover video-to-video, video-to-audio, empty-lane and additive selection, single and batch gain owners, invalid drafts, another clip's trim handle, and same-clip timing followed by a move or trim. **Nine cases failed before the fix; all eleven pass afterward.** The focused ownership, NumberField and Editor run passed 67 cases across three files. An independent reviewer also passed the 28-case ownership/NumberField subset and repeated the original incorrect-owner reproductions. The coordinating integrated run passed 203 unit cases across 27 files, type/lint/format checks, 5,868 reference checks and the production build.

## Existing height styles remain usable

The NumberField input retains its existing `style` prop and authoring selector. Its frame now follows the input height, while the 30 px stepper column stretches with it. The original Number story exposes that existing style object so the browser check passes `style.height: 64` through the actual component.

The check measures a **64 px input, frame and stepper column**, two **32 px cells**, matching top/bottom bounds and a working pointer step from 160 to 176. Resetting the story restores the native default **36 px frame and two 18 px cells**.

One earlier-bundle diagnostic could not inject the prop through URL args because the old story did not expose a style arg. It observed an empty input style and failed before measuring custom geometry. That diagnostic is recorded as an unsuccessful injection, not as measured evidence of the old clipping. The fixed-height compatibility risk was established by inspecting the previous CSS.

## Browser qualification

| Canonical scope                                                                                                                                                          | Passed |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -----: |
| Existing Editor workflows: split/undo, move/trim, inspector/resize, export, narrow controls, crossfade, navigation retention, source replacement and theme/accent colors |      9 |
| Existing NumberField workflows: Settings typing/retention, Editor Undo/fractional steps and original Controls/geometry                                                   |      3 |
| New original-owner/cancel and same-clip timing-to-gesture workflows                                                                                                      |      2 |
| New actual height-style contract                                                                                                                                         |      1 |
| **Total**                                                                                                                                                                | **15** |

The isolated run used one worker and reported 1.4 minutes. Local qualification used cached Firefox build 1543 with its matching Playwright 1.63.0 runner; the project remains on Playwright 1.65.1. Temporary test copies differ only in the runner import and normalize byte-for-byte to their canonical files. No assertions or timeouts were relaxed. All browser contexts were closed after the run.

![The original Number Controls field in light theme on the qualified follow-up bundle](number-field-review-followup-light-2026-11-29.png)

This capture shows the preserved default field drawing after committing 112 kbps. The 64 px contract is proved by the geometry assertions described above. Browser behavior and geometry checks do not establish native pixel equivalence or human acceptance. Locale parsing, native reset menus and the other explicitly documented differences in the [NumberField contract](../number-field.md) remain unchanged.
