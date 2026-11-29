# Editor source replacement review

The source replacement follow-up adds a reviewable, undoable operation to the Editor simulation. Its authority is `EditSourceReplacement.qml` and the `edit-source-relink-review` recipe from ExoSnap 0.11.0, pinned to `69a17774178de752f59305330ba05a3a8ec08a8a`. It is independent of the native media engine.

The new story is **Windows / Editor / Source Relink Review**, with ID `windows-editor--source-relink-review`. The explicit preset contains one two-second audio source, `Commentary.mkv`, with clips on A1 Game and A2 Microphone, an empty V1 track, a 0.5-second playhead, the Media panel and an open source review.

## What the transaction preserves

Every clip now references a stable source ID. The source registry stores identity, availability, duration and audio-selection metadata separately from timeline edits. Opening the review pauses playback and leaves document history unchanged. Cancel dismisses the draft without modifying the source or its clips.

The review shows current and replacement paths, expected and observed SHA-256 values, replacement duration, the greatest source endpoint used by an affected clip, the affected clips and available audio streams. Apply requires explicit adoption when identity differs, enough replacement duration for all existing source ranges, at least one selected audio stream when audio is present, and confirmation when selected streams contain overlapping content. Review again recomputes the derived verdict without changing document history.

Apply updates only the selected source and the availability/source-duration metadata of clips that reference it. Clip IDs, source IDs, track assignments, timeline positions, durations, source in-points, linked groups, gain and transforms remain intact. The entire operation creates one undo entry. Undo restores the original source identity, availability and audio metadata; redo restores the replacement. Changes to unrelated sources are preserved.

Source cards use the registry in both Project and Media. Their action menu can reopen a review for an available source. Missing-source cards and the clip inspector open the review for that specific source. The missing-media preset now matches the source-backed arrangement: an unavailable 30-second Practice source adds a video/audio pair at 159.2–189.2 seconds, leaving the original six clips available.

## Deliberate simulation boundaries

The replacement selector offers recovered content, changed content and a too-short excerpt. These are deterministic metadata fixtures. Their fingerprints are SHA-256 values of named synthetic fixture labels; they are not hashes of a user recording. The dialog explicitly says that no file is read. The changed-content fixture includes a Combined mix choice to exercise the overlap confirmation rule.

The native review's 620 px width, whole-window centering, scrollable body and bounded affected-clip list guide the layout. The sample selector and Combined mix row are added fixture controls. The shared dialog includes a Close button. Time values retain the simulation's `mm:ss.mmm` format. Audio choices are stored as source metadata; the simulation does not read files, verify real media bytes, route audio, decode footage or encode exports. The separate `edit-source-audio-choice` family remains reference-only.

The supplied native capture shows adoption already checked and its two audio rows unselected. This local fixture starts with adoption pending and the existing Game/Microphone choices selected, so the identity gate can be exercised immediately. The unresolved audio-choice background from the native recipe is not implemented by this review. These are explicit differences in the local preset, not an assertion that its initial state matches every native control.

The extra fixture controls make the audio choices require scrolling. The existing minimum 30-second timeline extent also compresses this two-second fixture compared with the native reference. Both differences remain visible in the capture and are outside this bounded replacement transaction.

## Verification

All 39 Editor reducer and React interaction tests passed after the feature was wired. The nine new tests cover source identity, exact missing/relink fixtures, duration and adoption gates, overlap decisions, scoped updates, edit preservation, cancellation, missing-source recovery and undo/redo. The tests were observed failing before their implementations were completed. Global TypeScript and scoped ESLint checks passed.

All eight workflows in `tests/editor.spec.ts` passed across the combined run and a focused isolated rerun. The combined run passed seven cases, including the new source-review workflow in 12.7 seconds. Its first cold workspace mount exceeded the existing five-second assertion while four Firefox suites competed for local resources; the application was fully rendered by the failure screenshot, with no recorded page error. The same split workflow passed in isolation in 8.7 seconds without changing application code, test assertions or timeouts.

The new source-review workflow verifies dialog width and whole-window centering, identity adoption, duration rejection, overlap confirmation, review refresh, scoped Apply, identity restoration with Undo, and missing-source recovery followed by Undo/Redo. The other seven Editor workflows retain their existing split, drag, trim, inspector, panel, export, responsive timeline, junction and navigation coverage.

## Capture and provenance

The [source review capture](editor-source-relink-dark-1280x800-candidate.png) shows the German dark preset in a 1280 × 800 application. Its dialog measures 620 × 563 pixels at x=330, y=118.5, centered in the whole window. The scrollable review body measures 440 pixels high. No uncaught page errors were observed.

![Source replacement review in dark appearance](editor-source-relink-dark-1280x800-candidate.png)

The [JSON manifest](editor-source-relink-2026-11-29.json) records image, source and built-asset hashes, geometry, browser runtime and test provenance. This is a working-tree follow-up to `c4289864c35af5881640236d6601c80e10571157`; the base revision alone does not identify the uncommitted rendered candidate. The local run used a compatible cached Firefox with Playwright 1.63.0, while the canonical project retains Playwright 1.65.1. Only the temporary test copy's runner import changed.

These checks support the stated local behavior and geometry. They do not claim native pixel equivalence, media-engine equivalence, WebGPU parity or human visual acceptance.
