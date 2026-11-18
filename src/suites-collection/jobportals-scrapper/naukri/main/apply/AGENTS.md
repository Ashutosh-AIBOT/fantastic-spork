# naukri / main / apply

**Purpose:** The rules of applying, with no Electron: `page.ts` reads what Naukri shows (a page snapshot) before and after Apply is pressed (ready, already applied, closed, company site, check, questions, something new); `guard.ts` says whether pressing Apply is allowed now and why not.

**Rules:**
- Pure and tested on snapshots; the browser window that collects snapshots and clicks is `src/main/naukri/apply-controller.ts`.
- Apply is off until the person turns it on, needs their confirmation each time, and is held to the per-hour and per-day limits.
- A check or captcha stops everything and is never worked around; questions are read, not invented; files <=120 lines.

**Test:** `npx vitest run tests/unit/naukri-apply.test.ts`
