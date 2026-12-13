# Solism

Clarity. Mastery. Ascension.

Read [the public edition](https://solism.solarityai.com/), explore [The Solist Codex](https://solism.solarityai.com/codex/) or [begin a five-minute meditation](https://solism.solarityai.com/practice/?session=plan#timer).

## Develop and verify

Use Node.js 24 and npm. Run `npm ci` and `npm run dev` to start the local site. Astro produces static HTML, with small browser scripts for the timer and leadership example.

Run `npm run check && npm run build && npm test` for TypeScript, static routes, links, chapter consistency and interaction logic. Run `npx playwright install chromium` once, then `npm run test:browser` for the browser checks. The tests start a local preview. Set `SOLISM_TEST_URL` to check an existing deployment.

## Edit the edition

Each Markdown file in `src/content/codex/` holds a chapter. Its filename is its permanent public address. Edit its title, description, number, closing question and prose in place. The contents, chapter pages and continuous reading view all use this collection.

The home, practice, questions and about pages live in `src/pages/`. Session prompts and rules for the hypothetical election live in `src/lib/`. Shared typography, navigation and original art live in `src/styles/`, `src/layouts/` and `public/art/`. The locally hosted Cormorant Garamond font files carry their own SIL Open Font License in `public/fonts/OFL.txt`.

## Deploy and roll back

The public hostname is a Cloudflare Workers custom domain on the static-assets-only Worker named `solism`. Cloudflare manages its DNS and TLS. A separate Pages project automatically checks trusted changes to `main` and builds a preview of the edition. Branch builds are disabled.

After the desired revision reaches `main`, run `npm ci`, ensure the Chromium test browser is installed, and run `npm run deploy` from a trusted machine with Wrangler authorized for the project. The release command verifies the checkout against public `main`, builds the site, runs static and browser tests, and tags the Worker version with the Git revision. No hosting credentials belong in the repository or a pull-request build.

To restore an earlier release, run `npx wrangler deployments list`, identify the previous known-good **version ID**, then run `npx wrangler rollback <version-id>`. Confirm the homepage, a chapter and the practice timer. Keep the custom domain attached. Revert the source change on `main` before publishing the next edition.
