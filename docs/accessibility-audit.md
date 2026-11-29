# Bounded accessibility audit

This audit covers the rendered Recorder, Settings and Editor stories in both dark and light appearance, using aqua accent, English locale and a 1600 × 1100 browser viewport. The entire Storybook iframe, including the Design Studio workbench, was scanned with **axe-core 4.14.1** and its default rules. Each case used a fresh browser context; the rendered theme, accent and locale were checked through the actual controls. No accessibility rule was disabled.

## Measured build

The final scan recorded Storybook index SHA-256 `707bcd990a3f124e8ccac5626c0cb637992b3e7644ab404d3c3caaed9342e6bd`, iframe SHA-256 `1f67bd90744fd8b560ab456d32a2bd87754ee2c8366e3a6a15ca6e8243087c7a`, and an index modification time of `2026-11-29T05:51:20.281Z`. The sorted relative-path/hash manifest of all 47 built JavaScript and CSS files has SHA-256 `a2f07e6c67a6a1b22308d3c8d1073629612392cb008f319687c32cce81a866c9`. These identify the audited artifact; later source changes require another built scan. Firefox used the installed Playwright engine. This is automated browser evidence, not an assistive-technology or complete WCAG conformance certification.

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

Thirteen focused tests cover the portal menu's clipping escape and scaled placement, live theme/accent/locale propagation, arrow/Home/End keys, disabled actions, Escape containment, Tab dismissal and focus return; Dialog containment across buttons, links, textareas and inputs; Cancel-first confirmation; segmented selection; search clear/refocus; and disabled switch/range behavior. The closed-menu ARIA relationship is also asserted against the existence of its target.

The integrated Firefox Editor workflow additionally exercised the narrow 860 px track menu with real pointer input. Menus retain limitations: native submenus and type-ahead are not ported, and disabled native-button items are skipped by arrow navigation. Dialog sizing and browser focus outlines remain distinct from Qt. The shared range control uses the browser's native semantics; DOM tests alone do not establish every browser's range keyboard stepping behavior.

The implementation follows the interaction intent documented in the W3C [menu-button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/), [modal-dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [radio-group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/), with the limitations above. Contrast interpretation follows [WCAG's contrast-minimum guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). This document does not claim full pattern or standard conformance from the bounded checks.
