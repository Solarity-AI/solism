# Working on Solism

Solism is a static Astro edition. Preserve its title, subtitle, teaching, anonymous authorship and editorial style. The visual rules are in [DESIGN.md](DESIGN.md). Keep reading available without JavaScript and ritual records on the reader’s device.

## Find the source and its test

| Change | Source | Focused check |
| --- | --- | --- |
| Chapter text or metadata | `src/content/codex/` and `src/content.config.ts` | After building, run `node --test tests/edition.test.mjs` |
| Chapter rendering | `src/components/ChapterText.astro` and `src/pages/codex/` | Build and run `npm run test:browser -- tests/browser/reading.spec.mjs` |
| Timer rules and ritual sessions | `src/lib/practice.ts` | Run `npm run test:unit` |
| Quotations and featured placements | `src/data/quotations.json`, `src/lib/quotes.ts` and `src/components/Quotation.astro` | Build, run `node --test tests/quotations.test.mjs` and `npm run test:browser -- tests/browser/quotations.spec.mjs` |
| Timer controls and local recovery | `src/scripts/practice.ts` and `src/pages/rituals.astro` (`src/pages/practice.astro` is the legacy alias) | Build and run `npm run test:browser -- tests/browser/practice-recovery.spec.ts tests/browser/rituals-move.spec.mjs` |
| Masthead and dropdowns | `src/lib/navigation.ts`, `src/layouts/Layout.astro`, `src/scripts/navigation.ts` and `src/styles/site.css` | Build and run `npm run test:browser -- tests/browser/navigation.spec.mjs` |
| Comparison essays | `src/data/comparisons.json`, `src/lib/comparisons.ts` and `src/pages/comparisons/` | Build and run `node --test tests/comparisons.test.mjs` |
| Brotherhood | `src/pages/brotherhood.astro` and `src/scripts/perspectives.ts` | Build and run `npm run test:browser -- tests/browser/brotherhood.spec.mjs` |

A chapter filename is its permanent address. Edit each chapter in place. The chapter page and the continuous edition share its Markdown and renderer.

Data pages: a page whose list or table can grow past about 20 items ships with every data operation that fits its data: search, filters, sorting, grouping, paging or "show more", a count ("12 of 340"), bulk actions and filter state kept in the address; check this whenever such a page is built or changed.

## Verify locally

Use Node.js 24 and install the locked dependencies with `npm ci`. Browser checks need Chromium. Follow the [README setup](README.md#develop-and-verify) on a fresh machine.

Use `npm run check` for types and templates. Run `npm run build` before checks that read the generated edition. Leave `SOLISM_TEST_URL` unset for local browser checks. The complete `npm run verify` starts a fresh preview on port 4322.

## Publish a change

Astro publishes files in `public/` verbatim. Stage intended public assets and run `node scripts/check-public-assets.mjs` from the repository root. Keep credentials, personal files and machine-specific settings outside the edition.

Open a pull request against `main`. Site releases use the clean, merged revision and the [documented release and rollback procedure](README.md#deploy-and-roll-back).
