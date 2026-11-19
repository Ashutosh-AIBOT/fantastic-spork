# jobportals-scrapper / shared-jobportal

**Purpose:** The framework every job-portal suite shares: portal config types, permissions and the apply guard, the challenge detector, the form fill planner and the merged job index. No portal names and no Electron here.

**Public API:** `index.ts`. Portal suites import it; it imports only `src/shared` and the website-scrapers kit door.

**Rules:**
- Pure and testable: no network, no Electron, no React.
- Apply is always off until switched on; a bot check or captcha stops a run and is never bypassed; the fill planner never uploads files and never invents values.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/jobportals`
