# Selection keyboard synchronization follow-up — 2026-11-29

The slider bounds test now waits for each Home/End transition to appear in both the real input and the story's rendered value before sending the next arrow key. The strengthened focused Firefox case passed once in 9.8 seconds. Runtime code, timeouts and existing assertions are unchanged. The canonical JSON import retains `with { type: 'json' }`.

This is a test synchronization correction supported by the production trace and the installed Storybook source. The exact ordering of internal React/Storybook callbacks is inferred; those callbacks are not individually recorded in the trace. A fresh production Chromium run supplies the final published-checkpoint proof.

## Production evidence

The affected public run is [46242007795, job 141281222563](https://github.com/Exoridus/exosnap-design/actions/runs/46242007795/job/141281222563), testing release `675c7f7897915d965b9a831ae27cd7bd8dfcd85c`. It finished with 54 first-pass cases and one case passing on retry. This note does not reinterpret that result as a clean first-pass 55. The retained [public release manifest](public-release-675c7f7.json) records the publication provenance.

The inspected trace came from artifact `production-browser-evidence`, ID `15301614395`. The inner `trace.zip` SHA-256 is `831990cb35e9c9209c870442dbc5b712464aeef736d79cfaee611814cdfff29b`. The archive reports Playwright 1.65.1 and Chromium, using the public Pages URL at a 1600 × 1100 viewport. The error context and unchanged failure image were also inspected. Raw trace data remains outside the public repository.

The explicit focus action resolves the live `Quality` range with `min=-10`, `max=10`, `step=2.5`, initially `value=0`. ArrowRight and ArrowDown pass their value assertions. The only explicit focus operation is the initial range focus; no intervening focus action or navigation is recorded. All relevant snapshots remain in the same frame and story.

| Transition               | Trace observation                                                                                                                                                             |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| End → ArrowRight         | End completes at 65075.180 ms; ArrowRight starts 2.415 ms later. The snapshots still reuse the previous state before the subsequent assertion records input and output at 10. |
| Home → ArrowLeft         | Home completes at 65326.207 ms; ArrowLeft starts 2.710 ms later. Home's after-snapshot and ArrowLeft's action/after snapshots reuse the same unchanged snapshot tree.         |
| Failed minimum assertion | The locator first resolves value 10 twice, then value 7.5 twelve times. The final snapshot and image show both the input and rendered output at 7.5.                          |

These are trace-monotonic timestamps, not wall-clock or performance targets. The resulting 7.5 equals the preceding committed 10 minus one 2.5 step. There is no captured settled −10 state between Home and ArrowLeft. This is consistent with the next key reaching a controlled value that still reflected the preceding args update. The trace provides no evidence requiring a focus/remount runtime fix, but does not record every DOM key-event target or callback invocation.

## Source diagnosis

The [Range story](../../src/components/Selection.stories.tsx) passes `args.value` into the shared [Slider](../../src/components/index.tsx). Its callback records the action and calls Storybook's `updateArgs({ value })`; Slider itself is a controlled native range input without a custom keyboard handler.

In the installed Storybook 10.6.9 implementation, `useArgs` emits `UPDATE_STORY_ARGS`. `Preview.onUpdateArgs` updates the args store, awaits affected story renders, then emits `STORY_ARGS_UPDATED`. A pending render can enqueue a later render. This story does not use the mount-based play API, so its args update follows the rerender branch. The implementation is in `storybook/dist/_browser-chunks/chunk-6XF2INYL.js`, re-exported through `storybook/preview-api`.

That asynchronous boundary means the next browser key should not be sent merely because the preceding key-dispatch promise completed. The old test omitted an assertion between End and ArrowRight, and between Home and ArrowLeft. Its other sequential value changes already had intervening assertions.

## Bounded correction

[The canonical test](../../tests/selection-native.spec.ts) adds exactly four assertions:

- After End, require the input value **10** and the rendered output **10** before ArrowRight tests upper-bound clamping.
- After Home, require the input value **−10** and the rendered output **−10** before ArrowLeft tests lower-bound clamping.

The output check observes the canonical story args rendered by React, so a transient native input value alone cannot satisfy the synchronization condition. The original post-arrow bounds assertions, pointer drag checks, fractional-step checks and disabled assertions remain. There is no sleep, relaxed expectation, refocus, timeout change, retry increase or runtime modification. If Home/End fails to produce the expected controlled value, the new intermediate assertion fails directly instead of allowing a later key to obscure the failing transition.

## Focused verification

One refreshed Firefox run of `slider pointer, fractional steps and Arrow/Home/End remain bounded browser operations` passed with the matching Playwright 1.63.0 / Firefox 1543 runner against the existing reviewed local build. The temporary runner changed only the Playwright runtime import; the JSON import and attribute were preserved through a local file link. No rebuild or additional browser suite was run for this follow-up.

The local bundle digest was `3a4f3375be735e1dd44aa1dc0699b98ab81cde3ea0bfb664f7ef2150e2604375` across 65 JavaScript/CSS files. The strengthened canonical test SHA-256 was `b0511977082a02584ccd197f97cb457f05c8b6e6e57d75e67212663ef7fafe22`. This local result is distinct from the production Chromium evidence above and does not replace its recorded retry history. Historical selection evidence manifests were not modified.

## Subsequent public confirmation

[Run 46243372265](https://github.com/Exoridus/exosnap-design/actions/runs/46243372265) published checkpoint `e90c8dc08d8013588d490a106f48ce77749892b1` and completed all three jobs successfully. All 55 Chromium cases passed without retry on the CI fixture, then all 55 passed without retry against the actual public origin after its exact clean revision was verified. The independently decoded public report has zero unexpected, flaky or skipped cases. The [separate public manifest](public-release-e90c8dc.json) retains artifact provenance and screenshot hashes. This confirms the strengthened test at that checkpoint without changing the earlier run's recorded outcome.
