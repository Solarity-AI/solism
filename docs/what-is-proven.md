# What is proven

Each claim of this project, with its proof. "Start check" is `./start.sh --check`: it builds the edition and runs the tests in `tests/*.test.mjs` on the result. The browser tests run with `npm run test:browser`.

| Claim | Proof | State |
| --- | --- | --- |
| The Library has 1,800 entries in 60 categories across 6 sections | Start check, `library.test.mjs`: "the release refuses missing categories and counts only actual records", "every indexed entry is unique and has matching HTML and Markdown prose and citations" | proven |
| The 360 supplied entries keep their IDs and wording | Start check, `library.test.mjs`: "catalog preserves every approved ID and explanation with independently traceable corrections" | proven |
| Each ritual lasts 300 seconds, also after a pause, a reload or sleep | Start check, `practice-and-rules.test.mjs`: "paused time does not consume the session and reset restores five minutes", "elapsed time recovers through a reload or sleep and malformed saved sessions are ignored" | proven |
| 50 quotations, each once and matching the approved copy | Start check, `quotations-data.test.mjs`: "every quotation matches the approved reference copy byte for byte" | proven |
| The 6 comparison pages hold 10 entries each, with a checked source | Start check, `comparisons.test.mjs` | proven |
| Every internal link, anchor and file of the site exists | Start check, `edition.test.mjs`: "every internal link, anchor and page resource resolves in the built edition" | proven |
| Personal results stay out of the public index and can be deleted | Start check, `lab.test.mjs`: "the versioned Lab key preserves ritual marks and records cannot silently reappear after deletion", and `edition.test.mjs` for the pages | proven |

## Not proven yet

| Claim | What is missing | State |
| --- | --- | --- |
| The rituals and meditations improve clarity, focus or mastery | A study with participants. The edition offers them as a practice, not as a treatment | not proven |
| The Lab measures attention or prediction skill as a scientific test does | The scoring rules are tested; no study compares the results with a known test | not proven |
| Each Library entry reads its source correctly | A review of each source by a person; the tests check that a source is named, not what it means | not proven |
