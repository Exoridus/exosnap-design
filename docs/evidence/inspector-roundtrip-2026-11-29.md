# Inspector follow-up qualification

The integrated production candidate passed all four canonical Inspector workflows in Firefox in **36.4 seconds**. The temporary runner copy changed only the Playwright import; application source, assertions and timeouts were unchanged.

The suite exercised the full 15-step workflow, the official Storybook manager/preview channel, typed component properties, invalid import rejection, persistent named experiments and real shared Button styles. Resizing at 50% presentation scale updated the control's logical dimensions. Undo/redo, export, reset and import reproduced the same validated design document, and returning to Preview restored normal recording interaction.

The capture below is taken after the style operation at 75% presentation scale. White text on a deliberately chosen dark-blue button makes the experiment visible. This is an authoring proof, not an approved product palette or a native reference capture.

![Inspector with a real styled and resized Recorder button](inspector-component-surface-followup-candidate.png)

The [manifest](inspector-roundtrip-2026-11-29.json) records the base revision, dirty-source boundary, relevant source hashes, actual build information, asset digests and screenshot hash. The candidate builds on `569a21dd546915e3c457485a2317cf87c387452c`; that parent alone does not identify this rendering. Exact public-origin qualification is recorded separately after publication. No native pixel-equivalence or human acceptance claim follows from these workflow checks.
