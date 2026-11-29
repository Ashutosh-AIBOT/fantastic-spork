# main / scraper-control

**Purpose:** The Scraper Controller: which families of scrapers (jobs, company info, events, leads, news) each profile lets its agents read, who it may read from (grants), when its agent learns, and the person's own job choices (roles, years, places). Also the jobs report (what the job scrapers do each day).

**Interface:** `scraperControl()`, `registerScraperControl(store?, reportDeps?)`, `useScraperData(userData, kindOf)`, `scopeOfCard(cardId)` from `main/scraper-control`. Pure rules are in `shared/scraper-control.ts` (families, patches, `allowedSites`) and `shared/job-filter.ts` (`judgeJob`, `applyPrefs`).

**Rules:**
- The scrapers fetch ONCE for everyone (the union of what is switched on). Per-profile switches and grants decide only what enters a profile's knowledge scope, Best jobs and Knowledge Desk. No second scraper per profile.
- Defaults: everything off, except the owner (Jobs + News on, roles of roles-list.txt, 0-1 years) and the system profile (everything on, so a grant to it opens everything).
- The scrapers' database is opened READ-ONLY here. Nothing in this folder writes to it, deletes from it, or applies to a job.
- A job is hidden only for a stated reason (role, years, seniority, remote, place, skip word) and the page shows how many were hidden and why. A job that does not say its years is kept and marked "experience not stated".
- Input from the page or an agent goes through `applyPatch`: unknown fields ignored, numbers clamped, times checked.
- MCP (`card-control/tools/scraper.ts`): families, learning and job choices are `write`; granting other profiles' scrapers and changing what is sent to GitHub are `approve` (the owner clicks). No tool returns a token.

**Test:** `npx vitest run tests/unit/scraper-control.test.ts tests/unit/job-filter.test.ts tests/ui/scraper-control.test.tsx`
