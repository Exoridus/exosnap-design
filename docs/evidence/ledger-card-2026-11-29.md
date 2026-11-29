# LedgerCard verification

The reusable `LedgerCard` follows the principal contract of pinned `ExoLedgerCard.qml` at native revision **`69a17774178de752f59305330ba05a3a8ec08a8a`**. A labelled synthetic Diagnostics session supplies retained entries and connects occurrence, log and assisted-action callbacks to local application navigation. See [ledger-card.md](../ledger-card.md) for the source links, API and integration boundaries.

## Observed results

**Fourteen focused component, model and shell tests passed. Both canonical real Firefox workflows passed on the first run, in 13.6 seconds including runner setup.** No runtime, assertion or timeout changes were needed for the browser run.

| Browser workflow                                                                                                                                                                                      | Observed result     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Shared component: 44 px collapsed geometry, active/settled colors, Space and Enter behavior, Tab order, independent occurrence/log/fix actions, preserved inner disclosure and serialized story args  | Passed, 4.1 seconds |
| Integrated Diagnostics: retained evidence, exact log filter and focus, Editor seek, assisted Settings focus, condition settling, stopped ordering, optional-action removal and 50% scale at 860 × 700 | Passed, 7.0 seconds |

The first workflow measured the active dark surface as `rgb(48, 44, 36)`. The settled light surface was `rgb(244, 245, 248)` with warning border `rgb(167, 118, 26)`. Enter did not toggle the header; Space opened it, and Tab reached the first occurrence. Each nested action preserved the outer disclosure. Closing and reopening the card preserved the independent log disclosure. A new URL containing `active:false;expanded:true;count:3` produced the requested controlled presentation and an accessible description containing the updated count and settled wording.

The second workflow exercised the actual AppShell integration. Show in log filtered to `rec.audio.degraded`, yielded exactly one matching log row and focused Search. The 00:03 occurrence navigated to Editor with a `00:03.000` playhead. Check audio devices moved focus into the Audio tracks card; returning to Diagnostics retained the active condition. Only the separate fixture control settled it. Stopping retained both entries, put the budgeted GPU entry first, removed the current-session assisted action and moved focus to the surviving Reset control. At 50% preview scale the measured rendered/logical card-width ratio was 0.5, and the ledger had no horizontal overflow. The workflow observed no page errors.

The unit work included observed red phases for the absent component/model/integration and a concrete focus regression: removing the Stop control initially left focus on the document body. The final shell test requires focus on Reset after Stop, matching the browser assertion. The 14 focused cases comprise nine component, three pure model and two shell cases. Root's integrated phase-five run also passed all 191 unit cases; that broader run is separate from this focused evidence.

## Candidate captures

These three PNGs were captured from the actual application viewport and visually inspected. They use German, aqua accent, a 1280 × 800 logical viewport and 100% preview scale.

| Candidate                                                     | File                                                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Current session, active audio and collapsed settled GPU, dark | [ledger-current-dark-1280x800-candidate.png](ledger-current-dark-1280x800-candidate.png)   |
| Same current session, light                                   | [ledger-current-light-1280x800-candidate.png](ledger-current-light-1280x800-candidate.png) |
| Stopped session, GPU first with log excerpt open, light       | [ledger-stopped-light-1280x800-candidate.png](ledger-stopped-light-1280x800-candidate.png) |

The inspected current-session captures show the warning surface and border, readable evidence, native identifiers, occurrence link, independent log control and assisted action. The settled row uses the plain surface with a single elided evidence line. The stopped capture shows the retained GPU evidence first, two occurrence links, the open fixture log and the quiet audio entry below it. The synthetic-session explanation remains visible. The lower Diagnostics pipeline continues in the normal scrolling content area.

The supplied native active and after-stop screenshots informed the card implementation. No native screenshot is republished here, and these browser captures are **candidates, not an accepted native pixel match**. The surrounding synthetic Diagnostics page is not a reconstruction of the complete `live-degraded-expanded` or `live-after-stop-expanded` native family. The after-stop family remains reference-only. The live-degraded-expanded family retains its earlier partial healthy/degraded fixture route; these new ledger stories do not replace or qualify that route.

## Stories and provenance

The shared stories are `components-ledger-card--live`, `--active-evidence` and `--settled-evidence`. The two bounded local window stories are `windows-diagnostics-ledger--current` and `--after-stop`. The browser workflow reaches the stopped state by interacting with the current session, preserving its actual transition and retained data.

The browser run used Playwright 1.63.0 and cached Firefox build 1543 against the local production Storybook server. The canonical specification is `tests/ledger.spec.ts`, with deployment-prefix-safe relative routes and the repository's normal Playwright import. A compatibility copy changed only that import to use the already available matching Firefox runtime. Browser contexts and the managed server were closed after the run.

The tested build manifest records parent commit **`e623fbf77b11231150eedf5bf9f1e4bc14d047da`**, `sourceDirty: true` and build time **`2026-11-29T07:45:42.598Z`**. This is the integrated production bundle after the NumberField compatibility fixes, not a capture of a clean parent commit. The [evidence manifest](ledger-card-2026-11-29.json) preserves that exact build manifest, implementation/test digests, all built JavaScript/CSS asset digests and PNG hashes. Later documentation or publication commits do not retroactively change the tested build identity.

This qualification covers local component behavior and deterministic application navigation. It does not establish live diagnostic probes, native occurrence acquisition or debounce, real recording/media import, filesystem log collection, OS repairs, complete native window geometry, Qt animation/font equivalence or human visual acceptance.
