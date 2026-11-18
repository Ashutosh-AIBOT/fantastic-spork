# Hacker News: Who is hiring (job portal)

**Purpose:** Read the latest public job listings of Hacker News: Who is hiring and turn them into `JobItem` records (title, company, location, remote, salary text, posted date, apply URL).

**Public API:** `main/parse.ts` (pure: raw response text to `JobItem[]`) and, once the shared kit is ready, `main/scrape.ts` (fetch through the shared polite fetcher, then parse).

**Rules:**
- Read-only: no logins, no cookies, no form posts, no bypassing bot checks or paywalls.
- Respect robots.txt and the site's terms; if either forbids it, set `status` to `blocked` with the reason and stop.
- Parsing is pure and tested against a REAL saved response in `tests/fixtures/` (trimmed to 2-3 jobs); no live network in tests.
- Never copy shared code into this folder; import the shared kit through its one door.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers`
