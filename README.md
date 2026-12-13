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

Cloudflare Pages builds trusted pushes to `main` and publishes `dist/`. Its build command is `npm run check && npm run build && npm test`. Automatic branch previews are disabled. Publishing needs no deployment credentials in this repository. Deploy static files only.

To roll back, select a previously verified production deployment in the Pages project's deployment history and choose **Rollback to this deployment**. Revert the corresponding source change on `main` before the next release. Keep the custom hostname attached throughout.
