# website-control / renderer

**Purpose:** The control page of ONE website of the Domain Scrapper cards (any of the 8,000+): overview, schedule, power (on/off), logs and what was scraped. One generic page; the website comes from its id.

**Interface:** `renderer/index.ts` exports `WebsiteControlPanel({ siteId, projectName, onClose })`. Data only from `window.api.websiteScrapers` (`site`, `runs`, `items`, `run`, `setRule`, `scopeToggle`).

**Rules:** read-only toward websites; no website names in code; every file <= 120 lines; import only this folder, the kit door `../shared-website-scraper`, `src/components` (through its index) and `src/shared`.

**Test:** `npx vitest run tests/ui/website-control.test.tsx`
