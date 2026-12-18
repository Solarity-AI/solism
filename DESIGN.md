# Solism on screen and in print

taste: dark-rich

Solism uses the "Night Edition" design: a deep night-blue book page lit by 1 gold accent, classical serif display titles, quiet hairline rules, and the engraved sunrise frontispiece.

## Taste

- The page is night blue (`#0A1230`), never white, ivory or light. Under 5% of any first screen may be near-white.

- 1 accent (`#F0C068`), kept under 5% of any first screen. No pink, magenta, purple, red, brown, orange-brown, terracotta, olive or lime, anywhere, including images.

- Structure comes from hairlines, grid alignment and generous space: no coloured card fills, glow, blur, gradient fills on interface elements, pill buttons or corner radius over 2 px.

- Lots of room. Pages open without feeling zoomed in: at 1536×960 the first screen always shows the start of the next block. Cards never touch.

- Motion is a 150 ms hover transition and 1 fade-in of 240 ms on load. Nothing moves under reduced motion. A part revealed by a script after load never fades its text.

- Desktop (1536×960), ultrawide (2560×1440) and phone (360×780) are designed equally.

## Colour

All colour lives in `src/styles/tokens.css`. Other stylesheets use the roles and hold no raw colour values, except black on white inside `@media print`.

| Role | Value | Contrast on `--canvas` (measured) | Use |
| --- | --- | --- | --- |
| `--canvas` | `#0A1230` | — | page background |
| `--surface` | `#0E1838` | — | panels only: timer, forms, experiment panels, open menus |
| `--line` | `#24315F` | decorative | 1 px hairlines |
| `--line-strong` | `#3A4A85` | decorative | border of an open menu, chip or panel |
| `--control-line` | `#7F95D6` | 6.28:1 | input and control borders |
| `--ink`, `--ink-light` | `#EEF2FB` | 16.40:1 | primary text |
| `--muted` | `#A9B6D6` | 9.06:1 (8.58:1 on `--surface`) | secondary text, quiet labels |
| `--accent` | `#F0C068` | 10.90:1 (10.32:1 on `--surface`) | the 1 accent: primary button fill, link underline, numerals, 1 px rules, focus ring |
| `--accent-hover` | `#F6D08A` | — | primary button hover |
| `--on-accent` | `#0A1230` | 10.90:1 on `--accent` | text on the primary button |
| `--stim-blue` | `#46B1FF` | — | only `.lab .lab-word` (experiment stimulus) |
| `--stim-yellow` | `#FFCF33` | — | only `.lab .lab-word[data-ink="Yellow"]` |

1 accent, under 5% of any first screen. Structure by hairline, grid and space; no coloured fills, glow, gradient or radius over 2 px.

Links are `--ink` with a 1 px `--accent` underline. The primary button is `--accent` fill with `--on-accent` text (`2 px` radius, own width, never full width). The secondary button is `--ink` text with a 1 px `--accent` underline and no fill.

### Measured rules

`tests/browser/design-gates.spec.mjs` checks every rule on the rendered pages across the 3 views (`1536×960`, `2560×1440` and `360×780`):

- **G1**: `the page is night blue` (`rgb(10, 18, 48)` on every route).
- **G2**: `every painted colour is a Night Edition token` (no translucent `rgba()` values; only `.lab-word` may use the 2 stimulus tokens).
- **G3**: `no glow, gradient or round shape` (no `box-shadow`, `gradient`, `filter`, `backdrop-filter`, or border radius over 2 px).
- **G4**: `the accent stays under 5% of the first screen` (HSV saturation > 0.45 and value > 0.45 under 5.0%).
- **G5**: `one accent hue` (only the 15°–75° bins may hold 0.3% or more of the first screen).
- **G6**: `titles are Cormorant, text is Source Serif, controls are Bricolage` (controls and navigation at weight 500).
- **G7**: `the home title is at least 5 times the lede size at 1536 px`.
- **G8**: `sections breathe` (96–240 px between neighbouring Home sections on desktop; 64 px or more on phone).
- **G9**: `the first screen is not zoomed in` (`#journey-title` on `/` and the 3rd chapter on `/codex/` start inside 960 px at 1536×960).
- **G10**: `no text under 14 px` on every strict route at the 3 views.
- Plus the 2 baseline checks: near-white under 5% and banned families under 0.5%, and WCAG AAA (`color-contrast-enhanced`) text contrast.

## Type

Cormorant (500, 500 italic) sets titles, headings, mottoes, epigraphs and quotations. Bricolage Grotesque (500) sets navigation, labels, buttons and tabular numerals (no sans text at weight 700). Source Serif 4 (400, 400 italic, 600) sets lede paragraphs, body and long reading. All 3 are self-hosted under the SIL Open Font License (`public/fonts/OFL.txt`).

No text under 14 px.

| Element | Font | Weight | Size (desktop / phone) | Notes |
| --- | --- | --- | --- | --- |
| Home title `h1` | `--font-display` | 500 | `8rem` (128 px) / `4.5rem` (72 px) | line-height 0.95, letter-spacing -0.015em |
| Inner page title `h1` | `--font-display` | 500 | `6rem` (96 px) / `3.5rem` (56 px) | line-height 0.98 |
| Section heading `h2` | `--font-display` | 500 | `3rem` (48 px) / `2.375rem` (38 px) | line-height 1.05 |
| Card or row title `h3` | `--font-display` | 500 | `1.75rem`–`2rem` (28–32 px) | — |
| Motto, epigraph, quotation | `--font-voice` italic | 500 | 36–40 px / 26–28 px | motto colour `--accent` |
| Label (eyebrow) | `--font-ui` | 500 | `0.875rem` (14 px) | uppercase, letter-spacing 0.14em, `--muted` (`--accent` at most 2 times per page) |
| Navigation, buttons, numerals | `--font-ui` | 500 | `0.9375rem` (15 px) | numerals `tabular-nums` |
| Lede under a page title | `--font-reading` | 400 | `1.25rem` (20 px) / `1.0625rem` (17 px) | max 25em on Home, 30em on inner pages |
| Body and long reading | `--font-reading` | 400 | `1.125rem` (18 px) / `1.0625rem` (17 px) | line-height 1.55, max width 64ch |

## Space and shape

Spacing uses the 4 px scale in `tokens.css` (`--s-1` to `--s-24`). Sections sit 96 px apart on desktop and 64 px on phone; a first screen always shows the start of the next block; cards never touch.

Corners are square (`0 px`) on panels and surfaces, and `2 px` on interactive controls. Every link, button and summary is at least 44 px tall (`48 px` for primary buttons).

The layout is 1,360 px wide, and 1,840 px on screens of 2,000 px or more, where grids gain columns and prose keeps its 64ch measure.

## Illustration

The engraved frontispiece (`public/art/sunrise.svg`) is the only picture; the solar mark (`public/art/solar-mark.svg`) repeats in the masthead and footer; no new illustration without the owner's approval.

## Brief by default

Dense material is a native `<details>` row (no JavaScript): closed, it shows the verdict and 2–4 key facts; open, the rest in a 64ch reading column. This applies to the pairings on Home, the 10 entries of each comparison, library entries and secondary notes. Chapter text and the 50 quotes stay open.

## Reading and print

Use short headings, generous margins and 1 uninterrupted column for chapter text. Keep navigation and ritual controls reachable by keyboard. The sun and wordmark return home. Teachings, Library and Lab open 1 level of disclosure with 15, 8 and 6 links respectively. Brotherhood and Search take readers straight to their destinations. Narrow screens keep these choices inside 1 Menu.

In print, remove controls and colour: black text on white paper, every collapsed disclosure printed in full.

## Study and practice

Keep the introduction and the 2 primary actions above the edition routes. Daily Rituals uses the reader’s local time to suggest a session. A chosen session stays put. Data, Compute, Algorithm and Act share the 5 minutes in a 1, 2, 1, 1 minute sequence.

| Surface | Reading order | Interaction |
| --- | --- | --- |
| Library | Section, category, entry | Filter, then open a comparison |
| Concept Index | Letter, idea, related readings | Return to a specific passage |
| Search | Query, scope, ordered results | Browse by letter without scripts |
| Lab | Question, method, trial, outcome | Save only on request |

Keep the Library’s original headings, evidence and interpretation visible in print. A direct entry link reveals its details. Each explanation belongs in a comfortable reading column. Color accompanies the labels for trial conditions, and never acts alone to convey a response. The 2 stimulus colours (`--stim-blue` `#46B1FF` and `--stim-yellow` `#FFCF33` on `.lab-word`) are the only exception to the Night Edition palette.
