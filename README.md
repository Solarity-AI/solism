<p align="center"><a href="https://solarityai.com"><img src="docs/assets/solarity-ai-logo.png" alt="Solarity AI" height="44"></a></p>

# Solism

**Live demo:** https://solism.solarityai.com/

<!-- solarity-loc:start -->
![~1,700 lines of code](.github/badges/lines-of-code.svg)
<!-- solarity-loc:end -->

Clarity. Mastery. Ascension.

Read [the public edition](https://solism.solarityai.com/), explore [The Solist Codex](https://solism.solarityai.com/codex/) or [begin a five-minute ritual](https://solism.solarityai.com/rituals/?session=plan#timer).

## Start with 1 command

```
./start.sh
```

On a fresh clone it installs the packages, builds the edition and serves it at http://127.0.0.1:4321/. It needs Node.js 24. `./start.sh --check` builds it, runs the tests and stops.

[What is proven](docs/what-is-proven.md) lists each claim with its test, and what has no proof yet.

## Explore the edition

| Destination | What you can do |
| --- | --- |
| [Teachings](https://solism.solarityai.com/principles/) | Read a chapter and try 5 daily meditations of 300 seconds each. |
| [Library](https://solism.solarityai.com/library/) | Compare 1,800 entries in 60 categories across 6 sections. |
| [Lab](https://solism.solarityai.com/lab/) | Test predictions, compare attention conditions or measure responses. |
| [Brotherhood](https://solism.solarityai.com/brotherhood/) | Read the code and choose whether to open the Telegram group. |

[Search](https://solism.solarityai.com/search/) works on the device. With scripting disabled, browse the alphabetical directory. Queries, ritual progress and personal results stay out of the public index. Lab results stay in memory unless you choose to save them on this device. Use [Personal Results](https://solism.solarityai.com/lab/results/) to inspect, export or clear them.

## Develop and verify

Use Node.js 24 and npm. With nvm, run `nvm install` to select the project’s Node.js version. Run `npm ci`, then `npm run dev` to start the site at `http://localhost:4321`.

Install the Chromium test browser once with `npx playwright install chromium`. Run `npm run verify` for type checks, a fresh static build, edition tests and browser tests. Local browser checks start their own preview on port 4322 and stop if that port is occupied. The development server can stay open on port 4321.

| To check | Command |
|---|---|
| Release command construction, without publishing | `node --test tests/deploy-command.test.mjs` |
| Timer and leadership rules, before building | `npm run test:unit` |
| Types and Astro templates | `npm run check` |
| Files from an existing build | `npm test` |
| A browser interaction against the existing build | `npm run test:browser` |

Run `npm run build` after changing the source to refresh the existing build. For browser tests against a published site, set `SOLISM_TEST_URL` when running `npm run test:browser`.

## Edit the edition

Each Markdown file in `src/content/codex/` holds a chapter. Its filename is its permanent public address. Edit its title, description, number, closing question and prose in place. The contents, chapter pages and continuous reading view all use this collection.

The home, Principles, Rituals, Brotherhood, Origins (`about.astro`, published at `/about/`) and quotation pages live in `src/pages/`, with the six comparison essays at `src/pages/comparisons/`. `/practice/` is a non-indexed alias that forwards old ritual links, with their query and fragment, to `/rituals/`. The 4 navigation pillars and their 3 disclosure panels come from `src/lib/navigation.ts`. Ritual session prompts live in `src/lib/practice.ts`. Shared typography, navigation and original art live in `src/styles/`, `src/layouts/` and `public/art/`. The locally hosted fonts live in `public/fonts/`.

## Edit the Library and Lab

The [taxonomy](docs/solism/taxonomy.json) fixes category order, paths and practice levels. The [catalog](docs/solism/catalog/) contains the 360 supplied entries. Keep their source IDs, ranks and cohorts intact. Document changes to citations, reach and wording in [source-corrections.json](src/data/source-corrections.json). Check each scene and each audience or recognition claim separately against the named work or source. Date changing figures.

The other 48 category files live in [the research collection](src/data/library/). Each has 30 records. Keep the stable entry ID when a title changes. Each source needs an edition or author, a link and a passage locator. Check the account, its connection to Solism, its limits and the question it raises. Compare neighboring categories for repeated episodes. A cross-reference adds no entry.

[Library generation](src/lib/library.ts) validates the records and supplies the same prose to the category pages and the [Markdown edition](https://solism.solarityai.com/library/markdown/index.md). After building, run `node --test tests/library.test.mjs`. Source interpretation and checks of external websites are separate from these repeatable local tests.

The [Lab protocols](src/lib/lab.ts) define the conditions, stopping points and scoring. Keep random fixtures inside tests. Exercise storage denial, interruption and deletion separately from the ritual timer. The [public index](src/lib/public-index.ts) takes only public text.

## Edit the quotations

The 50 quotations at `/quotes/` and every featured placement come from `src/data/quotations.json`. Each entry keeps its permanent ID: `S` for Solist aphorisms, `F` for other voices and `E` for esoteric texts. Its lowercase ID is its anchor, such as `/quotes/#s03`. Its `chapter` number names the paired chapter, never the source of an outside quotation.

Solist aphorisms stay anonymous and carry no author or source. Every other entry needs an `author`, a `work` and an `https` source `url`. The `featured` map fixes 15 placements: the home inscription, one epigraph per chapter number, one reading per ritual session ID and the Origins placement. `selectedIds` in `src/lib/quotes.ts` orders the 10 records shown at `/quotes/selected/`. The Brotherhood page cites S07 directly, outside the featured map.

`src/lib/quotes.ts` validates the file when the site builds. A missing or duplicate ID, repeated text, an absent credit, an invalid chapter or a dangling placement stops the build. `src/components/Quotation.astro` renders each quotation. After an edit, build and run `node --test tests/quotations.test.mjs` and `npm run test:browser -- tests/browser/quotations.spec.mjs`. Check changed source links by hand: the site never fetches them.

## Edit the comparisons

The six comparison essays come from `src/data/comparisons.json`, one key per page such as `closest-philosophies`. Each holds a `title`, an `intro` and 10 ranked `entries` with `name`, `idea`, `agreement`, `disagreement`, a `chapter` number and a `source` with `title`, `locator` and an `https` `url`. `src/lib/comparisons.ts` stops the build on a missing page, a gap in the ranking, an incomplete source or a name used twice. Check changed sources by hand and run `node --test tests/comparisons.test.mjs` after building.

## Deploy and roll back

The public hostname is a Cloudflare Workers custom domain on the static-assets-only Worker named `solism`. Cloudflare manages its DNS and TLS. A separate Pages project automatically checks trusted changes to `main` and builds a preview of the edition. Branch builds are disabled.

Run the staged public-asset check with `node scripts/check-public-assets.mjs`. Verify the exact revision with `SOLISM_TEST_URL` unset and port 4322 free. Confirm that no other publication is underway.

After the desired revision reaches `main`, run `npm ci`, ensure the Chromium test browser is installed, and run `npm run deploy` from a trusted machine with Wrangler authorized for the project. Use the npm script on Windows, macOS and Linux so the release uses the same npm installation that launched it. The release command verifies the checkout against public `main`, builds the site, runs static and browser tests, and tags the Worker version with the Git revision. No hosting credentials belong in the repository or a pull-request build.

To restore an earlier release, run `npx wrangler deployments list`, identify the previous known-good **version ID**, then run `npx wrangler rollback <version-id>`. Confirm the homepage, a chapter and the ritual timer. Keep the custom domain attached. Revert the source change on `main` before publishing the next edition.

## License

Free to download and use, personally or inside your organization, under the [Solarity AI Use License](LICENSE). Selling, redistributing or publishing modified versions needs written permission from Solarity AI LLC.

---
Made by [Solarity AI](https://solarityai.com) · Always Better.
© 2026 Solarity AI LLC. Solarity AI™ and the Solarity AI logo are trademarks of Solarity AI LLC. Free to use under the [Solarity AI Use License](LICENSE); see [TRADEMARKS.md](TRADEMARKS.md).
