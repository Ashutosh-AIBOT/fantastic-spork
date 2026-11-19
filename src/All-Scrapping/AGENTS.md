# All-Scrapping

**Purpose:** Everything that collects information from outside the app, in four sections: `suites-collection` (the full controllers, job portals, lead scrapers and flows, one isolated folder per website), `domains-scrapper` (the domain list and the engine that reads each domain), `tester-website-scrapers` (the shared scraper kit and the per-site readers) and `world-leaders` (public, well-known people grouped by field).

**Rules:**
- Each folder is isolated: it imports only its own folder, the shared kit through its door, `src/shared` and `src/components`; never a sibling suite.
- Read-only toward websites: polite, slow, robots.txt respected, no bypass of any check; only public information.
- The doors (`suites-collection/index.ts`, `surfaces.ts`, the sites lists) are generated: run `node scripts/gen-collections.mjs` and `node scripts/gen-website-scrapers.mjs`.

**Test:** `npx vitest run tests/architecture tests/unit/website-scrapers`
