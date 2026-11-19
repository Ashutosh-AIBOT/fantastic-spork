# domains

**Purpose:** The 100 knowledge domains the domain scrapper collects from, one folder each (number and name). The sites of a domain are the ones in the scraper kit list marked with that domain number.

**Rules:**
- One folder per domain, generated from `src/shared/domains.json`; edit that list, not these folders.
- A domain folder holds only its card (`domain.json`); the reading code stays in `domain-engine`.
- Read-only, polite and public information only.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
