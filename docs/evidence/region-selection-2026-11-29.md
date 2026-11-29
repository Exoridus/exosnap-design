# Region selection verification

The Region Selection stories implement the pointer and keyboard behavior of `app/quick/ExoSnap/Quick/RegionSelectionOverlay.qml` and `RegionSelectionWindow.qml` from ExoSnap 0.11.0, pinned to native revision `69a17774178de752f59305330ba05a3a8ec08a8a`. The backdrop is synthetic. The browser simulation does not capture the desktop, request screen permissions or start a native recording.

## Stories and source authority

| Scenario                  | Story ID                                     | Authority                                        |
| ------------------------- | -------------------------------------------- | ------------------------------------------------ |
| `region-selection-empty`  | `windows-auxiliary--region-selection-empty`  | Native source and supplied empty-overlay capture |
| `region-selection-drawn`  | `windows-auxiliary--region-selection`        | Native source and supplied drawn-overlay capture |
| `region-selection-locked` | `windows-auxiliary--region-selection-locked` | Native source; no supplied locked-state capture  |

The drawn fixture uses normalized coordinates `{ x: 0.15, y: 0.18, width: 0.6, height: 0.6 }`. On the default 1280 × 800 physical source this represents a 768 × 480 pixel capture region. Logical window dimensions and the studio's CSS preview scale are independent of that physical source size.

Dragging outside a selection draws a new one. Dragging its interior moves it within the monitor bounds, and each corner resizes it around the opposite anchor. The minimum size is 64 physical pixels per axis, bounded by the source dimensions. Arrow keys move by 2% of the source; Ctrl reduces that to 1%; Shift changes width or height. Enter applies any nonempty selection. The mouse Apply action also requires at least 8 logical pixels per axis, matching the native button gate. Escape cancels an unlocked overlay.

Applying locks the selection, disables Apply and removes the handles, dimensions and instruction. Pointer movement, arrow keys and Escape then leave it unchanged. Edit mode keeps these simulation gestures inactive while the studio selects the registered design elements.

## Observed verification

Seventeen reducer and React interaction cases passed. They cover normalized bounds, physical minima, all four corners, the physical-to-logical distinction, aspect presets, keyboard modifiers, Enter versus Apply eligibility, lock immunity, callbacks, cancellation and restored keyboard focus when a new preset reopens the overlay. The tests were observed failing before their corresponding implementations or focus fix were completed.

Two real Firefox workflows passed against the combined production build:

| Workflow                                                                                                                                                         | Observed result                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Drawing, moving, all four resize corners, 64 × 64 minimum, monitor-edge clamping, keyboard modifiers and Enter locking at a 960 × 600 logical size and 50% scale | Passed in 10.0 seconds                                     |
| Drawn preset in dark and light themes, mouse Apply locking, empty-state Escape cancellation and locked-preset immunity                                           | Passed in 9.8 seconds; 13.4 seconds including runner setup |

The second workflow initially encountered a Firefox target crash after navigating from the drawn story to the empty story while other browser suites were running. Its dark/light captures and Apply check had already completed. The same focused workflow passed after the other browser contexts closed. No implementation, assertion or timeout was changed for that retry. The cause of the original crash was not established; the initial trace and its digest were retained. The result above is qualification across the initial run and one isolated focused retry, not a claim that the initial two-test run was entirely green.

The local compatibility runner used Playwright 1.63.0 with cached Firefox build 1543. The canonical tests remain in `tests/region.spec.ts`, use the repository's normal Playwright import and use routes that retain a deployment URL prefix.

## Candidate captures and provenance

The three candidate PNGs were captured from the rendered Region window and visually inspected. The drawn captures use German, aqua accent, a 1280 × 800 logical viewport and 100% preview scale. The empty capture uses English at the same dimensions. Theme-specific selection borders, corner handles, dimension chips and Apply controls are visible in the drawn captures; the empty capture shows the instruction and disabled Apply action.

| Capture      | File                                        |
| ------------ | ------------------------------------------- |
| Drawn, dark  | `region-drawn-dark-1280x800-candidate.png`  |
| Drawn, light | `region-drawn-light-1280x800-candidate.png` |
| Empty, dark  | `region-empty-dark-1280x800-candidate.png`  |

The adjacent `region-selection-2026-11-29.json` records SHA-256 values for the candidate PNGs and implementation/test files, the exact build manifest, the browser runtime and the initial failure. The build identifies parent source revision `c4289864c35af5881640236d6601c80e10571157` with `sourceDirty: true`; it contains the Region changes before their subsequent publication. It must not be described as an exact capture of the clean parent commit.

The native screenshots guided geometry, theme styling and the default fixture. The four shades use the source's exact 128/255 black alpha, and the borders, handle sizes and 16 px control insets follow the source. Font rasterization, final typography measurements and native pixel equivalence remain unqualified. The original native PNGs are not republished here, and the locked scenario has no native screenshot comparison. Candidate visual review does not imply human acceptance.
