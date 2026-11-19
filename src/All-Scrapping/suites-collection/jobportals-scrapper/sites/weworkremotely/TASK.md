# Task: We Work Remotely

Endpoint to verify first: `https://weworkremotely.com/remote-jobs.rss` (feed).
Note: RSS feed of remote jobs. Check robots.txt and the terms; company and title are packed into the item title.

Steps (do them in this order; stop at the first one that fails and report why):
1. Fetch `/robots.txt` of the site and read the terms or API page. Record the result in `site.json` (`robots`: allowed|disallowed, `tos`: allowed|prohibited|unknown, with one line of proof in `quirks`). If scraping is not allowed, set `"status": "blocked"` with the reason, delete this TASK.md step list and stop.
2. Fetch the endpoint ONCE (polite: one request, real User-Agent with a real contact). Save a trimmed real response (2-3 jobs) to `tests/fixtures/`.
3. Write `main/parse.ts`: a pure function `parse(raw: string, ctx: { siteId: string; now: string }): JobItem[]` using the `JobItem` type from `../../shared-website-scraper` (title, url, publishedAt, snippet, sourceId, siteId, hash, fetchedAt, company, location, remote, salaryText, postedAt, applyUrl). Empty or missing fields are `''`/null, never invented.
4. Write the test `tests/unit/website-scrapers/sites/weworkremotely.test.ts` that parses the fixture and asserts the exact values of every field of the first job.
5. Set `"status": "ready for the shared kit"` in `site.json` and write down in `quirks` anything the kit must know (rate limit, attribution text, pagination).
Do not write `scrape.ts` until the shared kit exposes a job fetch helper.
