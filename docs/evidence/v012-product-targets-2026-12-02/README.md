# v0.12 product Targets — browser evidence

This folder contains actual production-browser captures and a downloaded Target bundle for [Draft PR #4](https://github.com/Exoridus/exosnap-design/pull/4). The final captures come from clean implementation commit **`8bb245f4bc8bced7da28b012163d75735b1f0d3a`**, tree **`24c06e5e324320fba81b042cbb0d7d7441fa33ff`**. A later evidence/documentation commit does not relabel these images as a different runtime.

The complete Chromium suite passed **157 tests in 30 files** with one worker and no retries. TypeScript, ESLint, Prettier and both production builds also passed on this source. [Build identity](build-info.json), [browser receipt](browser-receipt.json) and [manifest](manifest.json) preserve the source commit, dimensions, byte counts and SHA-256 hashes. The manifest includes all 21 selected final-run PNGs, five starting-state captures and the byte-identical exported ZIP. The later catalog-test correction described below changes test grouping only; the latest complete suite contains 159 cases.

## Inspect the implemented workflows

![Proposed v0.12 workflow catalog at 1440 pixels](after/review-v012-catalog-1440.png)

| Area                 | Actual capture                                                                                                                         | Review focus                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Released Current     | [Retained default](after/review-v012-current-retained.png)                                                                             | Accepted v0.11 composition and separate development proposals                   |
| Target discovery     | [Desktop catalog](after/review-v012-catalog-1440.png), [phone catalog](after/review-v012-catalog-390.png)                              | Five workflow groups and 26 named proposed states                               |
| Setup                | [Dark / English](after/setup-prerequisite-dark-en.png), [light / German](after/setup-prerequisite-light-de.png)                        | Current-user installation, runtime prerequisite, permission context and actions |
| Optional diagnostics | [Measured companion](after/diagnostics-companion-running-dark-en.png), [policy stopped](after/diagnostics-policy-stopped-light-en.png) | Collection lifecycle and unavailable versus measured evidence                   |
| Project recovery     | [Retained checkpoint](after/v012-editor-recovery-dark.png)                                                                             | Recovery remains available until an explicit successful save                    |
| Missing media        | [Relink review](after/v012-editor-relink-review-dark.png)                                                                              | Candidate validation before changing source identity                            |
| Multi-track Editor   | [Linked tracks](after/v012-editor-multitrack-dark.png)                                                                                 | Shared Editor, linked edits, typed tracks and timeline scrolling                |
| Recording recovery   | [Failed finalization](after/review-v012-recording-failed.png)                                                                          | Original candidate and error retained through retry                             |
| Keyboard authoring   | [900-pixel host](after/review-v012-authoring-900.png), [390-pixel host](after/review-v012-authoring-390.png)                           | Inspector focus and usable constrained-host controls                            |
| Independent proposal | [Saved Target](after/review-v012-target.png), [actual exported PNG](after/review-v012-target-export.png)                               | Scene editing, preserved Lab work and portable output                           |

![Multi-track Editor from the qualified browser run](after/v012-editor-multitrack-dark.png)

The six other final-run images retain the existing Current/Lab/Target, scaled gesture and export regression views. An older test fixture's synthetic local approval exercises storage behavior; it is not maintainer acceptance. The desktop Lab frame includes the existing saved-Target notification over part of the lower inspector. That dismissible status clears after four seconds and does not move focus; the static frame preserves the observed overlap.

## Run and inspect the preview

The qualification run attached to [Draft PR #4](https://github.com/Exoridus/exosnap-design/pull/4) provides **exosnap-design-review-pr-4** and **browser-evidence**. Select the run whose head matches the PR. The review archive includes the built Storybook/Studio and the existing server. Extract it, run `node scripts/serve.mjs`, then open <http://127.0.0.1:6007/studio/>. No package installation is needed for this built preview. The [review guide](../../preview-review.md) contains the complete interactive journeys and reproducible qualification commands.

The [actual proposed-Target bundle](export/v012-target-bundle.zip) was downloaded by the authoring browser journey. It contains `design.json`, `Design.tsx`, `screenshot.png` and `HANDOFF.md`. The test checks document equality, the development scene and source pin, handoff provenance, and the 480 × 300 logical PNG. The screenshot is plain rendered pixels; its provenance is supplied by the adjacent bundle files and manifest. TSX uses this repository's real shared components and DesignReplay.

## Source identity and preserved evidence

| Reference                  | Pinned identity                            |
| -------------------------- | ------------------------------------------ |
| Accepted Current v0.11.0   | `cee33654a26bb10e3ad020e62f75e2c4756d337b` |
| Historical native captures | `69a17774178de752f59305330ba05a3a8ec08a8a` |
| Inspected native `next`    | `6eeebec5f805cac09e342285cc8f029ba61b2c6c` |
| Starting merged Studio     | `d82c6fdacfbf0ae6c07ed9b8671eb3f6f9c482aa` |

Reference verification passed 7,535 checks, including all 38 development files against the read-only native checkout's actual bytes and exact HEAD. All 102 historical evidence files, totaling 3,084,354 bytes, remain unchanged. The complete local integration unit run passed 622 tests in 76 files; the PR's exact-head CI repeats the full gate after subsequent documentation/evidence commits.

The [initial hosted run](https://github.com/Exoridus/exosnap-design/actions/runs/46997708572) passed all 622 unit tests and produced all 21 review images, but its rapid 26-state export test required one retry. The trace recorded ten successful downloads within 899.227 ms and no eleventh download after a normal click. This is consistent with [Chromium's per-frame burst limiter](https://chromium.googlesource.com/chromium/src/+/161a1cb83f8996c1e8ce8cd47022bf7936f85d59/third_party/blink/renderer/core/frame/local_frame.cc#4200). The same scene/provenance/export assertions now run in three independent page fixtures with 9/9/8 exports. All 30 repeated cases passed in 51.2 seconds with two workers and zero retries, exercising 260 real JSON downloads. This preserves coverage without sleeps, longer timeouts, altered security settings or product changes. The final exact-head run on the PR qualifies that follow-up separately.

The [starting captures](before/) show Current, Setup, Editor and Lab at desktop/constrained/phone sizes. They used manual Playwright capture with different browser launch options from the final suite. They provide visual context and do not assert pixel equality. The shared primary-button hover ink and light-theme tint correction follows the unchanged released/native-next ExoButton and ExoTheme sources; the accepted baseline is not advanced.

## Scope of qualification

The final images were inspected by the assistant, including responsive layouts and the actual exported PNG. The browser suite exercises user-visible actions, storage and history preservation, keyboard focus, accessible roles and contrast checks. Chromium is 158.0.8127.0 with Playwright 1.65.1; the local run selected a temporary compatible browser executable without changing committed dependencies, assertions or timeouts. Hosted CI uses its installed Playwright Chromium and keeps its own source-bound receipt.

No native Windows/Qt execution or human visual acceptance is asserted. Installation, UAC, project disk transactions, real-media recovery and elevated diagnostics remain deterministic browser models. Native pointer-based track reordering and the full native transient-state matrix remain outside this implementation. All eleven native screen and 145 component visual-qualification statuses remain unchanged. This Draft does not modify native ExoSnap, merge changes, or deploy a release.
