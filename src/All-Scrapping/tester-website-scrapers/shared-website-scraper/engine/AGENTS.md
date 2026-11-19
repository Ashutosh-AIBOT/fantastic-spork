# shared-website-scraper/engine

**Purpose:** Running one site once (runSite) and a small queue that caps how many sites run at the same time.

**Also:** `createGenericScraper` reads any site with no code of its own (announced feed, usual feed addresses, then headline links); the service runs a `pool` of such sites only while `scopeOn` says so (25 never-run sites per step, a rest of a day after five bad runs).

**Hardening:** a page that asks for a login or a human check is reported as blocked and not read (nothing is done to get past it); a blocked site rests a week; items of sites that are off for everyone and followed by nobody are deleted once a day (`prune`); Global Settings → Domain scrapers has a master pause.

**Public API:** exported through `../index.ts` only.

**Rules:**
- Pure and injected: no Electron, no file system, no clock or network except what is passed in.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers`
