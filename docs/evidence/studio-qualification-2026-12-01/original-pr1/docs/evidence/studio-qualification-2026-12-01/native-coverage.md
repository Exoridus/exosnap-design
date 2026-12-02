# Native source coverage and reconciliation

## Accepted authority

Current follows released **ExoSnap 0.11.0**, source commit **`cee33654a26bb10e3ad020e62f75e2c4756d337b`**. The supplied native screenshots remain historical evidence from **`69a17774178de752f59305330ba05a3a8ec08a8a`**. No native repository content or accepted baseline was changed during this qualification work.

A read-only comparison used `git show` at both exact revisions and recomputed SHA-256 values. All **173 catalogued source files** and all **145 component source hashes** match the released commit. Of the 145 QML items, **143 are unchanged** from the capture revision. The three changed manifest files and their complete hashes match [product-baseline.json](../../../references/product-baseline.json):

| Source under `app/quick/ExoSnap/Quick/` | Historical capture-source SHA-256                                  | Released source SHA-256                                            |
| --------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `AppShell.qml`                          | `3d6559af339287b88c320c33bbec2b811647c700a7089b033c33ccc9f1c8973f` | `048e844726db750acb26ca47017af3db628fcd6f2c0b90f0146213e32dda0157` |
| `DiagnosticsWorkspace.qml`              | `b3195de735770d6d82076271f63392553451439d6983420c07813b8c10771345` | `fa03084b4c017c68d11b91cbb355853da6f06129a694101bec40e0693963eeb3` |
| `QuickApplication.cpp`                  | `43bcba55f79a8bf14bc943012c129ba32b6e618c8d69598420d1d6b6e954f1cf` | `0ebf7ce0ee764ab7faf3bef1073eb4795cdfef5310359047fedb6310fc3c0ceb` |

The QML changes concern Diagnostics loading/readiness. The C++ changes tighten automation capture-target selection and acknowledge pending Editor imports. This comparison covers the catalogued files; it is not a claim that the entire native repository differs in only three files.

The [source manifest](../../../references/source-manifest.json) and component mappings retain released hashes. The screenshot index, public samples, scenario capture definitions and imported-asset provenance retain their historical revision and hashes. The Reference library now labels **Capture revision** and **Current source** separately. Source reconciliation does not establish fresh native execution or visual equivalence.

## Coverage categories

The [component inventory](../../../references/component-coverage.json) separates implementation scope from visual qualification:

| Category                        | Count | Interpretation                                                                                                         |
| ------------------------------- | ----: | ---------------------------------------------------------------------------------------------------------------------- |
| Implemented principal contracts |    36 | A reusable counterpart implements the main semantic behavior; complete native properties and geometry are not implied. |
| Composed                        |    11 | Shared controls or an inline composition represent the source item.                                                    |
| Partial                         |    92 | Material behavior, drawing or source-specific properties remain incomplete.                                            |
| No active released counterpart  |     6 | Recording Clips are release-disabled; five legacy Settings/Updater helpers are unused by released windows.             |
| Visually qualified components   |     0 | All 145 component rows remain `not-qualified`.                                                                         |

All 11 application screens remain partial. Native recording, devices, media decoding/encoding, filesystem operations, installation and updates use bounded browser simulations.

The evidence catalog remains **614 reference compositions**, **219 native scenario families**, **171 registered native application scenarios**, and **1,496 screenshot metadata records**. Only the existing **14 reviewed native PNGs** are public. No new native image or unreviewed archive was published.

The [scenario support ledger](../../../references/scenario-support.json) now contains **215 local presets**, with **176 native families explicitly mapped** and **43 reference-only families**. The two additions are Logs/empty and Logs/long-message, registered after their actual composed fixtures passed. All family and composition visual qualifications remain unchanged.

## Product contracts corrected

| Surface                 | Corrected browser behavior                                                                                                                                                                                                             | Exact released authority                                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Recorder scene overlays | Pointer movement and resize hold a local draft. Release requests one canonical placement; cancellation, lost capture and a source lock discard the draft and restore the latest canonical geometry.                                    | `RecordWebcamOverlay.qml`, draft binding at lines 92–97 and gesture handling at 214–230 and 293–309.                 |
| Settings preset names   | Opening focuses the name field. Enter uses validation, duplicate/empty names remain open, and an active recording lock disables editing. Existing shared controls and name validation remain in use.                                   | `SettingsPresetNameDialog.qml`, submission at 20–28, initial focus at 44 and Return handling at 73.                  |
| Logs                    | Empty and long-message scenes have explicit initializers. The long warning preserves the released timestamp, category and safe placeholder path; filtering and copying retain the full message. Copy is disabled without visible rows. | `QuickApplication.cpp::applyDiagnosticsVisualScenarios`, lines 4408–4424; `LogsPage.qml` guards Copy with `canCopy`. |
| Reference metadata      | Historical image provenance and released Current source are labelled separately. Historical traceability links and checksums remain intact.                                                                                            | Existing product baseline, source manifest and screenshot index.                                                     |

Focused unit verification passed **40/40 tests** across the scene gesture, preset, Logs scene and scenario-support suites. Each new behavior test was observed failing before the corresponding correction. Scoped ESLint and formatting completed. Reference verification passed **7,255 integrity checks**, including the unchanged asset/capture identities and the two new explicit presets. The focused production-browser suite passed **5/5 cases** against the rebuilt integrated output. These results establish the tested browser contracts, not native visual acceptance or completion of the full integration suite.

## Browser evidence for the narrow Logs correction

The first production-browser run passed pointer cancellation and both EN/DE preset keyboard flows. Both Logs cases failed the same category-overflow assertion. The actual screenshots show `CaptureTargetDiscovery` crossing into the message column. A scoped rule now allows that category text to wrap within its existing column. After rebuilding, all five cases passed in Chromium **158.0.8127.0**, including the unchanged overflow assertions in both Logs cases. Both after screenshots were inspected; the category and message remain within their separate columns.

All four captures use the explicit **Logs / long-message** fixture, the **Current** workspace, a logical product size of **860 × 700**, and an unchanged **1600 × 1100** browser viewport. Each screenshot includes the surrounding workspace; the message is the safe source-defined fixture. These are actual browser screenshots without image edits and provide regression evidence, not native pixel comparisons.

| State                      | Locale / theme | Actual screenshot                                                     | SHA-256                                                            |
| -------------------------- | -------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Before wrapping correction | EN / dark      | [logs-long-before-en-dark.png](native/logs-long-before-en-dark.png)   | `4831bad32474c257ba69b060eb85aa6ee6253242d06cdcdd7d151ffa8dd1d25e` |
| Before wrapping correction | DE / light     | [logs-long-before-de-light.png](native/logs-long-before-de-light.png) | `682e68223a46044e1c8adef54df2dd534fac4e64a79c0be6fd00cc3b548ea692` |
| After wrapping correction  | EN / dark      | [logs-long-after-en-dark.png](native/logs-long-after-en-dark.png)     | `beec5f19821feab5a76a73babdab21440bd042fc955a0e7d62a4f77893b1099e` |
| After wrapping correction  | DE / light     | [logs-long-after-de-light.png](native/logs-long-after-de-light.png)   | `3a06b9b697beb9162b8144da11ffe7b515d911b3353c68c208c082bd091d8df8` |

## Remaining high-value gaps

- **Settings audio routing → Recorder dock:** the dock still presents legacy SYS/MIC controls instead of projecting the configured routing graph. A correct change needs legacy/routed mode, source participation, active live-mute state and coherent source-confidence state. Replacing the buttons alone would misrepresent the active-versus-next recording boundary. This gap is now explicit in the component inventory.
- **Scene configuration across navigation:** webcam/controller placement, visibility and stack configuration remain view-local and reset when Recorder remounts. The corrected pointer transaction does not imply shell-level scene persistence.
- **Native visual qualification:** Windows/Qt execution, fresh equivalent released captures, popup placement, scrollbars, text rasterization and the complete theme/state/size matrix remain unqualified. Generic preset dialog geometry and outside-click policy still differ from the native popup.
- **Logs depth:** native toolbar grouping, sticky auto-scroll, sequence-based row selection, bounded streaming history and native export/support-bundle dialogs remain partial or absent.
- **Other reference-only scenes:** transient Editor gesture states, selected Recorder/controller menus, expanded overlays, full-page Settings capture compositions and About copy states still require exact initializers. Similar names or manually reachable controls do not promote those families.

The result preserves a practical source-backed browser reference with explicit limits. Target acceptance and native implementation review remain separate from Current's accepted baseline.
