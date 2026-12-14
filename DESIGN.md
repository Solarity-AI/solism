# Solism on screen and in print

taste: dark-rich

Solism uses the "Solar Horizon" design: a deep night-blue page lit by vivid sky blue, forest green and solar yellow, with an illustrated sunrise on the homepage.

## Taste

- The page is night blue, never white or near-white. Under 5% of any first screen may be near-white.

- Colour is bright and energetic. No brown, red, terracotta, olive, pink, magenta or purple, anywhere.

- Every section and card has its own hue. Surfaces that touch are clearly different colours, and no card or band uses the page's blue.

- Lots of room. Cards are brief; detail opens on demand.

- Motion is a hover transition and 1 fade-in on load. Nothing moves under reduced motion. A part that a script reveals after load never fades its text: only its glow blooms.

- Desktop, ultrawide and phone are designed equally.

## Colour

All colour lives in `src/styles/tokens.css`. Other stylesheets use the roles and hold no raw colour values, except black on white inside `@media print`.

| Role | Value | Text on it |
| --- | --- | --- |
| `--canvas` (the page) | `#0A1230` | `--ink` 17.1:1, `--muted` 12.6:1, `--link` 9.9:1 |
| `--sky` | `#46B1FF` | `--ink-dark` 8.0:1 |
| `--solar` | `#FFCF33` | `--ink-solar` 8.6:1 |
| `--lagoon` | `#22D3C0` | `--ink-dark` 9.9:1 |
| `--meadow` | `#A6E22E` | `--ink-dark` 12.0:1 |
| `--forest` | `#0F5A34` | `--ink` 7.7:1 |
| `--tide` | `#0A5560` | `--ink` 7.9:1 |

A coloured surface is an element with `data-hue="sky|solar|lagoon|meadow|forest|tide"`. The attribute sets its fill and re-points `--ink`, `--muted`, `--link`, `--focus` and `--line` inside it, so text, links and focus rings stay readable on every hue. `data-glow` adds that hue's soft glow.

Text on solar yellow is deep blue (`--ink-solar`), so the soft edges of its letters blend through blue and never through olive.

Each section is its own colour world. Its Home card and its page header share 1 hue:

| Section | Hue |
| --- | --- |
| Codex | `solar` |
| Rituals | `sky` |
| Quotes | `forest` |
| Comparisons | `lagoon` |
| Principles | `meadow` |
| Brotherhood | `tide` |

The 5 stages of the path run forest, sky, lagoon, meadow, solar: from shelter up to the sun. The 10 entries of a comparison cycle through all 6 hues, so a repeat is 6 rows away.

### Measured rules

Colour difference is CIEDE2000 (about 2 is just noticeable; 20 or more is a clearly different colour).

- Surfaces that touch, sit side by side or nest differ by 20 or more. The closest pairs are forest with tide (21.1) and solar with meadow (23.2): avoid both where another hue fits.

- Every surface differs from the page by 12 or more (the closest, tide, is 28.6).

- Body text meets WCAG AAA (7:1 or more); nothing falls under 4.5:1. `--muted` is for the canvas only, never forest or tide.

- No opacity-dimmed text. Dim yellow over night blue turns olive, so yellow glows stay tight.

`tests/browser/design-gates.spec.mjs` measures these rules on the rendered pages at 1536, 2560 and 360 px, and prints the closest pair it found.

The primary button is solar yellow. The secondary button is sky blue on the page and outlined inside a coloured surface.

## Type

Bricolage Grotesque (500, 700) sets headings, navigation, buttons and numerals. Source Serif 4 (400, 400 italic, 600) sets body and long reading. Cormorant italic is the quoted voice: inscriptions, epigraphs and the quotes collection only. All 3 are self-hosted under the SIL Open Font License (`public/fonts/OFL.txt`).

Sizes are 14, 16, 18, 24 and 36 px plus 1 hero size. Headings use a line height of 1.2–1.3, paragraphs 1.5 or more, and prose stays within 64 characters.

## Space and shape

Spacing uses the 4 px scale in `tokens.css` (`--s-1` to `--s-24`). Cards have 32 px padding (24 px on a phone); sections sit 96 px apart (64 px on a phone).

Corners have 3 tiers: 8 px controls, 16 px cards, 28 px features. Every link, button and summary is at least 44 px tall.

The layout is 1,360 px wide, and 1,840 px on screens of 2,000 px or more, where grids gain columns and prose keeps its measure.

## Illustration

The homepage opens on a wide illustrated sky: night blue deepening to sky blue, a solar-yellow sun rising behind forest and meadow hills. It is the homepage's 1 showpiece. The solar mark repeats at the masthead and the close of the book, and 5 small line drawings follow the path from preservation to joy, each in its card's ink.

Art files hold only the palette's colour families.

## Brief by default

Dense material is a native `<details>` card (no JavaScript): closed, it shows the verdict and 2–4 key facts; open, the rest. This applies to the pairings on Home, the 10 entries of each comparison and secondary notes. Chapter text and the 50 quotes stay open.

## Reading and print

Use short headings, generous margins and 1 uninterrupted column for chapter text. Keep navigation and ritual controls reachable by keyboard. The sun and wordmark return home. Teachings, Library and Lab open 1 level of disclosure with 15, 8 and 6 links respectively. Brotherhood and Search take readers straight to their destinations. Narrow screens keep these choices inside 1 Menu.

In print, remove controls and colour: black text on white paper, every collapsed card printed in full.

## Study and practice

Keep the introduction and the 2 primary actions above the Library and Lab invitations. Daily Rituals uses the reader’s local time to suggest a session. A chosen session stays put. Data, Compute, Algorithm and Act share the 5 minutes in a 1, 2, 1, 1 minute sequence.

| Surface | Reading order | Interaction |
| --- | --- | --- |
| Library | Section, category, entry | Filter, then open a comparison |
| Concept Index | Letter, idea, related readings | Return to a specific passage |
| Search | Query, scope, ordered results | Browse by letter without scripts |
| Lab | Question, method, trial, outcome | Save only on request |

Keep the Library’s original headings, evidence and interpretation visible in print. A direct entry link reveals its details. Each explanation belongs in a comfortable reading column. Color accompanies the labels for trial conditions. Never depend on color alone to convey a response.

The 6 Library sections use tide, solar, lagoon, forest, sky and meadow in reading order. Keep Solar Horizon typography and spacing consistent with the neighboring teaching pages.
