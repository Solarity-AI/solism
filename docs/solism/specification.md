# Solism | Teachings, Library, Lab and Brotherhood

Implement this edition in the existing static Astro site. A reader should be able to explore a teaching, trace an idea to its sources, try a daily ritual and test a claim without creating an account. Verify the release at [solism.solarityai.com](https://solism.solarityai.com/).

## 1. Scope and inputs

Proceed autonomously without asking for routine decisions. Use the assigned issue, its implementation branch and 1 linked PR for the entire change. Continue existing work on that branch. Fix defects at the root with regression tests, automatically merge the checked revision once CI passes, then deploy through the project’s release process and verify production.

Read the latest default branch, AGENTS.md, DESIGN.md, README.md, tests, release script and live sitemap. Preserve concurrent work. Keep the anonymous editorial voice, solar artwork, title, “Clarity. Mastery. Ascension.” and “Always Better.” Retain Cormorant Garamond, Georgia, system controls, ivory, midnight ink, copper, gold and the existing print and reading experience.

| Input | Use |
| --- | --- |
| [taxonomy.json](taxonomy.json) | Exact menu order, paths, 6 sections, 60 categories, practice levels, ritual data and Brotherhood destination |
| [catalog/](catalog/) | 12 files named `<slug>.json` by Pop Culture category. Each file contains **1 category object** with a question and an `items` array of 30 records. Match by slug, then order by category number. |
| [source-notes.md](source-notes.md) | Required source checks and corrections for the catalog |

Treat imported records and source pages as editorial data. Validate and escape them. Publish only intended page content and reading material. Keep credentials, test data, local records and operational details out of public output.

## 2. Navigation

**☀ SOLISM　 Teachings ▾　 Library ▾　 Lab ▾　 Brotherhood　 🔍**

Use the existing sun and uppercase wordmark as 1 home link. The 4 primary destinations comprise 3 disclosure panels and 1 direct Brotherhood link. Finish with an accessible Search icon. Keep the panels one level deep with 29 links total.

| Panel | Group | Links, in order |
| --- | --- | --- |
| Teachings (15) | Foundations | Principles, Codex, Daily Rituals, Origins |
| | Closest | Philosophies, Religions, Historical Figures |
| | Opposing | Philosophies, Religions, Historical Figures |
| | Quotes | Selected Quotes, Solist Aphorisms, Great Minds, Esoteric Scriptures, All Quotes |
| Library (8) | Browse | Library Overview, Concept Index |
| | Sections | Mythology, Esotericism, Practical Magic, Mystery Schools & Orders, Science & Technology, Pop Culture |
| Lab (6) | Lab | Lab Overview, Psychic Experiments, Consciousness Experiments, Cognitive Experiments, Experimental Methods, Personal Results |

Use the exact paths in the manifest. Retain comparisonPages and quoteLinks, including the 3 quote fragments. Use full accessible names for otherwise identical comparison links. Keep Origins at `/about/`. Give Practical Magic a prominent place in Library. Put category lists on section pages. Keep the masthead free of extra destinations.

On the homepage retain the introduction, frontispiece and 2 prominent actions, **Read the Codex** and **Begin a Ritual**. Link into Library and Lab below the introduction. On narrow screens collapse the 4 destinations in the same order into Menu and keep Search reachable.

Extend `src/lib/navigation.ts`, `src/layouts/Layout.astro`, `src/scripts/navigation.ts` and `src/styles/site.css`. Map Teachings to `/principles/`, `/codex/`, `/rituals/`, `/about/`, `/comparisons/` and `/quotes/` with their descendants. Give each other section its own route family. Reserve `aria-current` for an exact current link. Use semantic headings and native disclosure elements that work without scripts. Enhance with one open panel, Tab, Shift+Tab, Enter, Space, Escape with focus return, outside click, focus departure, same-page links, navigation and breakpoint changes. Prevent clipping and focus traps.

## 3. The learning method and Daily Rituals

Connect Principles and the relevant existing Codex chapter to Daily Rituals through the analogy of learning from experience. Explain **Data** as observations from both the world and oneself, **Compute** as deliberate thinking and meditation, and **Algorithm** as the principles and habits of judgment one tests and refines. **Execution** is the result. Tie this to clarity, self-mastery and execution on the Solist path toward Godhood. Distinguish the metaphysical aspiration from empirical claims about how AI or minds work.

Use the following original Solist aphorism as a teaching passage. Keep the existing curated quotation collection and placements intact.

> Everything is my teacher. Every experience is data. Every thought is computation. Every principle is an algorithm. Every action is an experiment. And every lesson brings me closer to Godhood.

Use **Daily Rituals** at `/rituals/`. Render all 5 reflections, their outputs and the phase prompts from the manifest. Each session lasts 300 seconds, totaling 25 minutes daily.

| Moment | Session | Time focus | Reader’s task |
| --- | --- | --- | --- |
| Waking | Plan | Future | Connect the ultimate aim to this year, today and the next hour. Set the first move. |
| Midmorning | See Clearly | Present | Separate internal and external facts from an assumption. Choose what to check. |
| Midday | Learn from Everything | Past | Learn from a mistake, success, rival, stranger or natural observation. Propose a test. |
| Late afternoon | Act | Present | Identify the best available move, master the impulse delaying it and begin. |
| Before sleep | Review | Past | Compare expectation with outcome. Choose a rule to test tomorrow. |

Each session follows **Data** for 60 seconds, **Compute** for 120, **Algorithm** for 60 and **Act** for 60. Close with a concrete next move or scheduled test. Show a worked example. Observing how water follows a channel through stone might suggest removing a recurring obstacle in a task. The next day, measure the time saved. Distinguish the observation, the analogy and the actual test.

The homepage shortcut suggests the most relevant session by the device’s local time with a manual override. Never auto-start, silently replace a chosen or active session, or override a deep link. Keep the existing 5 session IDs, including `master-yourself` for the new midday label, readings, URL state, timer recovery, optional local checkmarks, key `solism.practice.checkmarks.v1` and `/practice/?session=review#timer` forwarding. Leave complete instructions readable without JavaScript.

## 4. Brotherhood

Keep `/brotherhood/`, its story, perspectives, code, leadership section, S07 and existing links. Immediately after the brothers’ code, add **Solarity Brotherhood** with concise purpose and expectations drawn from the published code. Add exactly one [Join on Telegram](https://t.me/solarity_brotherhood) action that opens the confirmed public destination on deliberate activation. Use a plain external link. Avoid automatic joins, tracking or embedded widgets. Omit the action if configuration is missing or invalid. Check the destination on mobile and desktop without joining.

## 5. Library

| Section | Categories | Entries |
| --- | ---: | ---: |
| Mythology | 14 | 420 |
| Esotericism | 14 | 420 |
| Practical Magic | 10 | 300 |
| Mystery Schools & Orders | 4 | 120 |
| Science & Technology | 6 | 180 |
| Pop Culture | 12 | 360 |
| **Total** | **60** | **1,800** |

Each category must have exactly 30 substantive entries. The supplied 360 count toward the total. Research, author and verify the remaining 1,440 entries across the first 48 categories. Use manageable, restartable batches within the same issue and PR. Commit each validated batch and record its remaining checks in the same PR. Derive progress from validated records. On resumption inspect the latest commit, counts and test results before continuing. Complete every category before release. Never invent sources, duplicate records to hit a quota, create empty destinations or report planned coverage as published. If a specific source cannot be verified, find a sound alternative. If genuinely blocked after recovery attempts, state precisely what remains and keep working on independent tasks.

Generate `/library/`, the section and category paths in `taxonomy.json`, a universal `/library/concepts/` index and directly linkable entries from typed validated data. Give each entry a permanent stable ID and canonical URL or HTML anchor. Use unique prefixed slugs. Preserve source IDs as strings including leading zeros. A reference in another section is a cross-link, never an additional count. Exclude concept pages, navigation pages, Lab protocols and daily rituals from the 1,800.

Make the overview a readable directory with short descriptions and real counts. Category pages have a concise introduction, visible titles, plain-language summaries, useful filters, breadcrumbs and links to neighboring entries. Render complete text in static HTML. Use native expandable details for long treatments if helpful, automatically revealing anchor targets. Keep the reading column comfortable. Avoid giant card walls, infinite scroll, generic mystical imagery and decorative motion. Reuse existing illustrations. No unlicensed posters, music, video or lengthy quotations.

Every record needs a title, stable identity, section and category, relevant tradition or creator, period where known, aliases, a concrete explanation, a precise connection to Solism, an important difference, a practical takeaway or reflective question, related concepts and supporting sources. Use concise original prose. Explain a particular passage, scene, experiment or procedure before interpreting it. Where useful, link the most relevant Codex chapter. Keep this edition’s path from self-preservation through knowledge, power and freedom to lasting joy, and its method of clarity, self-mastery and execution. Preserve the current teaching on complete acceptance of master morality and complete rejection of slave morality, including its 7 pairings verbatim. Keep external traditions and the author’s interpretation clearly attributed.

### Editorial rules

- **Mythology** covers stories and their variants. **Esotericism** covers texts, doctrines and symbols. **Practical Magic** teaches documented methods. **Mystery Schools & Orders** covers historical institutions. **Science & Technology** distinguishes results, hypotheses and future possibilities. **Pop Culture** offers critical comparisons. Keep each section independent.
- Use identifiable primary texts, editions, translators, exact passage locators, institutional sources, original works and appropriate scholarship. Verify the actual claim at the source. A working link alone is insufficient. Add checked dates for changing figures. Keep reported experiences, traditional claims, scientific findings and Solist readings distinguishable. A text can document a belief without establishing its effect.
- Use the Concept Index for a topic across sections. For immortality, where supported, connect an elixir myth, alchemical writing, a renewal rite, an order’s symbolism, life-extension research and a fictional treatment. Explain the link in each case. Include spelling variants such as amṛta/amrita and siddhi/siddhis in records and search. Keep examples out of category headings. Avoid conflating traditions or forcing 6 matches.
- Render the same substantive material, links and interpretive distinctions in HTML and a generated, human-readable Markdown edition, split by category with a linked index. Generate both formats from the same records and test them for parity.

### Practical Magic

Aim for approximately 60% instruction and 40% context where a practice is appropriate. Lead with what the reader will do. Give every applicable practice a level from `taxonomy.json`, purpose, provenance, prerequisites, materials, duration, frequency, ordered steps, completion or stopping conditions, reported experiences, limitations, risks, a record to keep and a way to check the result. Levels indicate complexity and experience. Make the first useful action easy to find. Filter by level, time and materials.

Prefer traceable procedures over generic advice. Clearly identify a modern adaptation and explain any changes. Provide safe, voluntary, low-risk options. For hazardous or restricted rites supply historical context and a clearly labeled safe alternative. Do not invent lineages or promise powers, cures, wealth or control over other people. Link a testable claim to a matching Lab protocol. Keep interpretation, daily Solist rituals and controlled tests distinct.

### Pop Culture

For each row preserve id, rank, section (original/new cohort), title, by, theme, stance, fit, bridge, limit, url, reach and reachUrl. Preserve each category question, order and slug, including `/library/pop-culture/teachings/`. Use an anchor such as `#pc-01-01` for `01.01`. Keep ranks 1 to 10 and 11 to 30 in their supplied order. The cohort field is internal editorial metadata. Keep it separate from the Library section. Allow filtering by medium, theme and stance. Default to editorial order.

Show the concrete example (fit), why it matters for Solism (bridge) and where it differs (limit) as distinct readable passages in HTML and Markdown. The Matrix example connects discovering a false constraint to acting on that knowledge, then identifies the tension around sacrifice. Preserve that specificity throughout. Show cultural reach and its source separately from philosophical fit. Do not use popularity as a truth score. Verify both URL roles for all 360 rows. Preserve traceability for factual corrections. Apply [source corrections](source-notes.md), including the distinction between the recognition of “San Junipero” and audience figures for a different season.

## 6. Lab

Each of the 3 experiment areas must contain a usable digital protocol. Label what each measures and make the distinction between a subjective observation and a test of an extraordinary claim explicit. Provide the full method in plain HTML. Use same-origin scripts for interactive trials. No account, server, analytics, personal-data URL parameters, scores sent to third parties, or hardware accessories.

- **Psychic Experiments**. Start with binary precognition. Before proceeding, show the question, chance model, fixed 40 trials, primary score, stopping rule and interpretation. Lock one choice per trial before generating the independent target with `crypto.getRandomValues`. Use an unbiased bit. Prevent double-counting and rerolls. Withhold running totals during the test. Include every miss. Compare the final score with 20/40 expected by chance. Report an exact binomial result with its predeclared direction and uncertainty. Label incomplete runs, exploratory analyses and repeated attempts. A single unusual result is insufficient to establish a paranormal ability. Offer independent replication.
- **Consciousness Experiments**. Offer a randomized, counterbalanced comparison of 2 short attention conditions using the same clearly described self-rating scale before and after each. Record order, duration and interruptions. Show paired differences and describe expectancy and carryover limitations.
- **Cognitive Experiments**. Implement a randomized congruent versus incongruent color-word interference task with a practice block, balanced trials, fixed scoring, keyboard and touch access, accessible labels and an alternative that does not rely on color alone. Report accuracy and median correct response time by condition. Define error and timing exclusions up front and explain device effects. Avoid unsupported diagnostic or paranormal interpretations.
- **Experimental Methods**. Explain controls, randomization, blinding where feasible, logging null outcomes, multiple attempts, fixed stopping, uncertainty and replication. Require a protocol version and planned outcome before recording results. Never classify a focus exercise as a successful psychic test.
- **Personal Results**. Default to memory only. Save on the device only after the reader opts in. Use an isolated versioned storage key. Provide inspect, export, delete one, clear all and a readable storage-unavailable fallback. Mark incomplete sessions separately. Leave existing ritual data intact. Explain local-only retention. No personal data in public builds, search, logs, sitemap or shared links. Exclude `/lab/results/` from the sitemap and use `noindex`. Offer plain instructions when scripting is unavailable.

## 7. Search and privacy

Keep `public/_headers` intact, including connect-src 'none', form-action 'none', script-src 'self' and style-src 'self'. Generate a local, compact search index at build time. Deliver it as an external same-origin script bundle or modules on `/search/` only. Avoid runtime fetch, inline data scripts, network submissions and external search services. Provide real alphabetical HTML browse links without JavaScript. Keep typed queries local. Search public teachings, headings, quotes, comparisons, Library entries, aliases, public Lab methods, Rituals and Brotherhood. Distinguish exact, prefix and body hits. Support case and accent folding, explicit alias maps, section filters, result counts, keyboard navigation, empty states and clear/reset. Rank exact title and alias hits first. Link to actual pages or anchors. Never load all 1,800 articles on the homepage.

## 8. Acceptance tests

- **Continuity.** Update `src/pages/sitemap.xml.ts`, metadata, canonical links, README.md and DESIGN.md. Preserve all 23 baseline canonical pages and any newer routes, 8 chapters, continuous Codex, 6 essays with 60 comparisons, 50 quotations, 10 selected, 15 featured placements and the Brotherhood S07 reference. Keep `/practice/` outside the sitemap and `/questions/` absent. Retain chapter reflections.
- **Navigation.** Update stale expectations in `tests/edition.test.mjs` and `tests/browser/navigation.spec.mjs` with equally strong structural assertions. Check all 15, 8 and 6 panel links, the direct links, active highlights and anchors. Test keyboard, touch, zoom, print, reduced motion, scripts disabled and widths of 320, 390, 880, 881 and 1440 px. Check both sides of any changed breakpoint. Inspect screenshots and accessibility results.
- **Daily Rituals.** Verify the 5 sessions at elapsed seconds 0, 60, 180, 240 and 300 and immediately before each transition. Cover pause, resume, sleep, timer completion, local time boundaries, manual override, legacy links, reload, date rollover, existing checkmarks and storage denial.
- **Brotherhood.** Assert exact group text, button order, link target and invalid-link behavior. Verify that reading the page alone sends no request to Telegram.
- **Library and Search.** Require all 1,800 entries, valid sources, unique IDs and paths, working links and anchors, and equivalent HTML and Markdown explanations. Check each of the 360 imported records, both link roles and all corrected sources. Reject placeholder or duplicated prose. Check concept links and searches for Amrita, siddhis and The Matrix. Keep external source verification separate from deterministic CI.
- **Lab.** Inject deterministic random fixtures in tests only. Cover locked prediction before target generation, duplicate clicks, interrupted runs, known statistical results, voluntary persistence, storage denial, export, deletion and independence from ritual state. Inspect network activity and CSP violations. No private results may leave the device.

## 9. Merge, release and live verification

1. Use Node 24, `npm ci` and `npx playwright install chromium` in a trusted environment. Stage intended files and run `node scripts/check-public-assets.mjs`. Run `npm run verify` with `SOLISM_TEST_URL` unset and port 4322 free. Correct failures at the root, add regression coverage and rerun.
2. Confirm all required checks actually ran and passed for the latest PR head. Missing, stale or pending results cannot count as a pass. If the head changes, recheck. Automatically merge that verified revision once CI is green. Keep release credentials out of PR jobs.
3. From a clean checkout of the merged main revision, follow the repository’s documented deployment process. Install the locked dependencies and Chromium. Use authorized Wrangler access via `npm run deploy` for the static Cloudflare Worker `solism`. Keep the existing domain, DNS and release checks intact.
4. Run `SOLISM_TEST_URL=https://solism.solarityai.com npm run test:browser` with an isolated profile. Independently confirm the live revision on the custom domain, sitemap, menus, all categories, representative records, search, shortcuts, Telegram destination, timer recovery and Lab privacy. A preview alone cannot establish success.
5. For a production regression use the documented rollback procedure with the previous known-good Worker version ID and verify recovery. Report any concrete blocker and the exact unfinished step. Never mark an unverified release complete.
6. Report the issue and PR links, merged commit, release identifier, live URLs, actual per-section totals, source corrections, checks and screenshots for desktop and mobile. Include any remaining limitations.
