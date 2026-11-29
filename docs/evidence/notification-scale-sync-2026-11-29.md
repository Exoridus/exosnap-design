# Notification scale synchronization follow-up — 2026-11-29

The notification geometry test now acknowledges the rendered **860 × 700 logical viewport** and the actual **50% wrapper transform** before sampling notification bounds. The original 190 px hub width, 2 px bell offset and viewport-containment assertions are unchanged. The identical transition in the Diagnostics Ledger test receives the same preventive acknowledgement; no Ledger failure is claimed.

## Observed fixture result

[Run 46244020542, hosted fixture job 141286980568](https://github.com/Exoridus/exosnap-design/actions/runs/46244020542/job/141286980568) tested checkpoint `9ee7668f54a00a771a3cf32f955f0b323bbd3502` with Chromium / Playwright 1.65.1 at a 1600 × 1100 browser viewport. It finished with **54 first-pass cases and one notification case passing on retry**. The separate [public-origin job 141287555088](https://github.com/Exoridus/exosnap-design/actions/runs/46244020542/job/141287555088) verified the exact clean checkpoint and passed **all 55 cases without retry**. These are different jobs; the public result does not erase the fixture retry.

The inspected fixture artifact is ID `15303257614`, 6,185,899 bytes; its outer archive SHA-256 is `e4df38c2364373229f8a840e2448292a525515ba840b2c47770efc4fb6dffd03`. The inner `trace.zip` SHA-256 is `c5318cab8912a2b41e392a986d38ad36a094e9aad2e882a07049221edcad9233`; ZIP integrity passed. Raw trace data remains outside the public repository.

The trace directly shows the missing synchronization boundary:

- Before selecting 50%, the logical viewport and native wrapper are 860 × 700, with `scale(1)`.
- The select action finishes at trace time **49891.801 ms**. Its after-snapshot has the new **430 × 350** footprint.
- The hub bounding-box call begins **0.505 ms later**, and completes before the later snapshot shows the native wrapper at `scale(0.5)` at **49916.698 ms**.
- The original assertion then reports the sampled width **380**, expected **190**. This is a stale measurement taken during the applied-scale transition, not evidence that the settled hub has the wrong width.

These are trace-monotonic timestamps, not performance targets. The trace records the delayed wrapper transform; it does not individually record every React or ResizeObserver callback.

## Bounded correction

[Workbench](../../src/workflows/Workbench.tsx) changes the footprint to logical dimensions multiplied by the requested scale. [ScaledStage](../../src/reference/ReferenceCompare.tsx) observes that footprint with a `ResizeObserver` and then renders its native wrapper with `transform: scale(available / width)`. Completing `selectOption` therefore does not establish that the wrapper has applied the observed size.

The [notification test](../../tests/notifications.spec.ts) and [adjacent Ledger test](../../tests/ledger.spec.ts) each add three polling assertions: viewport CSS width `860px`, height `700px`, and wrapper computed transform `matrix(0.5, 0, 0, 0.5, 0, 0)`. The first two acknowledge the requested logical dimensions; the third acknowledges the actual rendered scale before the existing synchronous bounds reads. Ledger retains its original 0.5 ratio and overflow assertions. An unapplied or incorrect transform now fails at that explicit state boundary.

No runtime, timeout, retry, tolerance or existing assertion changed. No sleeps or forced interaction were added. Historical qualification manifests were not modified.

## Focused verification

Both scoped canonical cases passed once, serially with one worker and no retry, in **28.4 seconds** against the existing reviewed local bundle:

- `native notification hub geometry, urgency, keyboard dismissal and both appearances`
- `Diagnostics ledger retains evidence, filters logs, seeks Editor and routes assisted settings with scaled layouts`

The runner used matching Playwright 1.63.0 / Firefox 1543. Only the temporary test copies’ Playwright runtime import was substituted. No application rebuild or full-suite run was performed. This local check is distinct from the original hosted Chromium outcomes above; the strengthened test’s fresh hosted run remains the publication gate.
