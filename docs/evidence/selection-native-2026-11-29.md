# Checkbox and Slider qualification — 2026-11-29

Five browser workflows qualified the updated shared controls against the frozen integrated build. The checked behavior covers pointer and keyboard input, disabled precedence, controlled values, presentation states, both appearances and all four accents. These checks establish the stated component behavior and CSS drawing rules; native visual qualification remains **not-qualified**.

## Native correspondence

[ExoCheckBox.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoCheckBox.qml) supplies the 18 px indicator, minimum 24 px label target, 3 px vertical padding, 8 px label gap, 4 px indicator radius, native disabled colors and 1 px text-colored focus border around the whole label. The original check path from [ExoGlyph.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoGlyph.qml) is drawn in a 12 px box with a non-scaling 2 px stroke. The real browser checkbox retains its label association, Space activation and controlled callback. Its mixed dash is a documented web extension: the supplied QML defines checked and unchecked drawing but no separate mixed mark.

[ExoSlider.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoSlider.qml) supplies the 30 px control, 4 px track and 16 px thumb. Its inherited 6 px padding comes from the [Qt 6.12 Basic Slider](https://github.com/qt/qtdeclarative/blob/v6.12.0/src/quickcontrols/basic/Slider.qml). The input remains a direct child of `.exo-slider`, so the existing Inspector selector and explicit `style` prop still address the actual range input. The label and value readout are a web composition around that input.

Both controls derive their colors from the active tokens. Relative RGB calculations follow [ExoTheme.qml](https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/ExoTheme.qml) and [QColor's HSV lighter/darker implementation](https://github.com/qt/qtbase/blob/v6.12.0/src/gui/painting/qcolor.cpp), including saturation reduction when dark-mode brightness overflows. Browser color assertions allow a one-byte channel difference for rounding. A browser without relative-color support retains the resting color as its fallback.

## Measured change

The pre-change check ran against the unchanged release 4 bundle. It failed directly on the slider input height: **12 px observed, 30 px expected**. Its measurements and bundle hashes are retained in the JSON manifest; the raw trace and runner context remain outside the public repository.

| Property                          | Pre-change Firefox result |     Updated checked result |
| --------------------------------- | ------------------------: | -------------------------: |
| Checkbox input / drawn indicator  |      16 × 16 px input box | 18 × 18 px drawn indicator |
| Single-line checkbox label target |                30 px high |                 24 px high |
| Slider input height               |                     12 px |                      30 px |
| Slider inset                      |                      0 px |                       6 px |
| Gecko track computed height       |                    2.8 px |                       4 px |
| Gecko thumb computed height       |                     14 px |                      16 px |

The track and thumb values are exposed computed CSS dimensions. They are not measurements of Qt pixels or a cross-engine pixel-equivalence claim.

## Behavior and inspection states

The existing story IDs remain `components-selection--check` and `components-selection--range`. Typed Controls now expose checkbox default, hover and focused states, plus slider default, hover, pressed and focused states. Those presentation props reuse the selectors used by real input states. They do not take focus, change values or emit selection callbacks, and disabled styling takes precedence. Checkbox does not invent a separate pressed drawing.

Seven dedicated unit tests cover the input contracts, including the preserved range authoring target and explicit styles. Together with the shared accessibility and Inspector suites, the scoped check passed **25 tests**. The presentation API test first failed on the absent state binding, then passed after that API was implemented.

The five canonical browser workflows cover checkbox label clicks, Space and mixed-state clearing; actual Tab focus around the complete label; inactive disabled controls; range pointer clicks and drags; Arrow/Home/End; a fractional step of 2.5 across negative and positive bounds; theme/accent drawing; and real-versus-forced state comparisons.

The initial run passed four cases. Its fifth result was an incorrect test assumption: Space after a pointer click did not switch Firefox into `:focus-visible` modality. The test now uses Tab and Shift+Tab for sequential keyboard entry, while checking the successful toggle separately. That focused retry passed in 6.5 seconds. **No runtime or timeout change was made for the retry.**

## Reviewed captures and provenance

All five images below were reviewed at their original 1600 × 1100 viewport size. The component specimens, native colors, disabled treatments and focus boundaries were inspected. The slider page continues below the viewport; the capture does not claim to be a full-page image.

| Capture                                                                   | Appearance / accent | Observed state                                                        |
| ------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------- |
| [Checkbox dark](selection-checkbox-dark-violet-candidate.png)             | Dark / Violet       | Checked, unchecked, mixed, disabled, hover and focused specimens      |
| [Checkbox light](selection-checkbox-light-violet-candidate.png)           | Light / Violet      | The same specimens with native light colors                           |
| [Checkbox keyboard focus](selection-checkbox-keyboard-dark-candidate.png) | Dark / Aqua         | Real Tab focus after independent pointer and Space toggle checks      |
| [Slider dark](selection-slider-dark-violet-candidate.png)                 | Dark / Violet       | Bounds, current value, disabled, hover, pressed and focused specimens |
| [Slider light](selection-slider-light-violet-candidate.png)               | Light / Violet      | The same specimens with native light colors                           |

The [machine-readable manifest](selection-native-2026-11-29.json) includes the four native QML hashes, five source/test hashes from the first run, the final corrected browser-test hash, all 65 built JavaScript/CSS hashes, baseline measurements, image hashes and the exact verification history. The tested bundle digest is `f152ea3f56270a1600f8cdc67a8b6c2f1f965ccff97c74702024c62777b5481d`. The three selection runtime source hashes remained unchanged, and the coordinating agent confirmed that no rebuild occurred during this browser slot or its retry. Later NumberField builds produced different disk artifacts after the slot ended; those artifacts are not substituted for this tested snapshot. The source tree was dirty relative to the recorded base commit; that base commit is not presented as a clean published candidate revision.

## Remaining limits

Slider preserves the existing immediate browser `onChange` contract and numeric step API. Native call sites also use continuous `stepSize: 0` and pressed/release/Escape handling to commit or cancel a whole gesture; those interfaces are not supplied by this component. The source-backed drawing therefore does not imply complete native Slider behavior.

Qt/browser text metrics, SVG rasterization, device scale and exact color rounding remain visually unqualified. Chromium does not expose range pseudo-element geometry to `getComputedStyle` in the same way as Gecko; these local track/thumb measurements are Firefox-specific. The checks add no qualified native screen composition and make no claim of pixel equality across the 614 imported composition definitions.
