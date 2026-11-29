# Bounded accessibility audit

This audit covers the rendered Recorder, Settings and Editor stories in both dark and light appearance, using aqua accent, English locale and a 1600 × 1100 browser viewport. The entire Storybook iframe, including the Design Studio workbench, was scanned with **axe-core 4.14.1** and its default rules. Each case used a fresh browser context; the rendered theme, accent and locale were checked through the actual controls. No accessibility rule was disabled.

## Measured build

The final nine-case run recorded Storybook index SHA-256 `707bcd990a3f124e8ccac5626c0cb637992b3e7644ab404d3c3caaed9342e6bd`, iframe SHA-256 `e63341d283f140d16705298ff8818a329b472183e9f71b681b0349e2035ae110`, and an index modification time of `2026-11-29T05:56:26.865071+00:00`. The sorted relative-path/hash manifest of all 47 built JavaScript and CSS files has SHA-256 `0eec9009c308fb279e42da016a49dc9e0964a6125fb114621e8437e5a8588b63`. These identify the audited artifact; later source changes require another built scan. All six scan cases and all three component keyboard workflows passed in Firefox in 28.6 seconds. This is automated browser evidence, not an assistive-technology or complete WCAG conformance certification.

| Surface  | Dark                | Light               |
| -------- | ------------------- | ------------------- |
| Recorder | Zero axe violations | Zero axe violations |
| Settings | Zero axe violations | Zero axe violations |
| Editor   | Zero axe violations | Zero axe violations |

The final rescan verified the Settings page heading correction and the conditional menu relationship. Settings now has an intervening page `h2` before card `h3` headings. Closed menu triggers expose `aria-controls` only while their target popup exists. The earlier heading-order violation and incomplete ARIA-reference findings no longer occur in these six cases.

The preceding scan measured a 10 px workbench version label at **3.24:1 in dark appearance** and **4.12:1 in light appearance**. The implementation switched that label to the existing muted-text token; no palette color was changed. The current scan reported no measured contrast violation. The preceding Editor clip-name mismatch was removed by omitting incidental SCORE text from synthetic thumbnails while keeping the meaningful clip filename and full preview drawing.

## Remaining review scope

Automated incomplete results remain distinct from passes. Three contrast nodes per Recorder/Settings case lie over workbench gradient backgrounds. Editor has fifteen incomplete contrast nodes per appearance, including those gradient nodes, SVG preview text and timeline ruler/pseudo-element combinations that axe could not resolve. Label-content checks also need manual review for abbreviated/decorative compositions. No source palette contrast exception has been certified by this audit, and zero reported violations does not mean every rendered pixel has acceptable contrast.

The scan covers aqua only, two appearances, one locale and one viewport. It does not qualify all four accents, every focus/hover/error/disabled state, all 614 reference compositions, zoom modes, screen readers or native Qt accessibility behavior. The 145 source mappings and 614 compositions keep their visual qualification set to `not-qualified`.

## Shared-component behavior

Fourteen focused tests cover the portal menu's clipping escape and scaled placement, live theme/accent/locale propagation, arrow/Home/End keys, disabled actions, Escape containment, Tab dismissal and focus return; Dialog containment across buttons, links, textareas and inputs; Cancel-first confirmation; segmented selection; search clear/refocus; and disabled switch/range behavior. The closed-menu ARIA relationship is also asserted against the existence of its target.

The integrated Firefox Editor workflow additionally exercised the narrow 860 px track menu with real pointer input. Menus retain limitations: native submenus and type-ahead are not ported, and disabled native-button items are skipped by arrow navigation. Dialog sizing and browser focus outlines remain distinct from Qt. Real Firefox checks additionally verified range ArrowRight/End/Home stepping, Space/Enter switch activation, segmented arrows/Home/End, search clear/refocus and disabled controls. This qualifies the measured browser, not every engine or assistive-technology combination.

The implementation follows the interaction intent documented in the W3C [menu-button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/), [modal-dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [radio-group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/), with the limitations above. Contrast interpretation follows [WCAG's contrast-minimum guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). This document does not claim full pattern or standard conformance from the bounded checks.

## Reproduction and focus-timing regression

Run `npx playwright test tests/accessibility.spec.ts tests/components.spec.ts` after `npm run build`. The checked-in configuration serves the built artifact and uses Chromium by default; the measured local run used the available Firefox executable with the same canonical case bodies. The scanner is pinned directly to `axe-core` 4.14.1. Each scan attaches the full violation and incomplete-result JSON; no rule is disabled and only explicitly reported violations fail the automated gate.

A real-browser menu regression showed why DOM tests alone were insufficient: the initial focus call ran while the portaled menu still had `visibility: hidden` for measurement. Firefox rejected that focus. The correction waits for the visible position to commit and moves focus only on entry; later repositioning preserves the current item. A visibility-aware unit regression was observed failing before the fix and passing afterward. The browser tests verify first/last entry, resize without focus theft, disabled-item skipping, Escape return, confirmation Cancel focus and dialog containment/restoration.
