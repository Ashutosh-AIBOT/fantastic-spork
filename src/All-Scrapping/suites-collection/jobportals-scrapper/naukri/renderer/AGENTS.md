# naukri / renderer

**Purpose:** The screens: `NaukriJobsPage` (job cards, filters, posted and found times) and `NaukriControlPanel` (Searches, Schedule, Logs, Permissions tabs).

**Rules:** data only through `use-naukri.ts` (`window.api.naukri`); empty states say what is missing; nothing is faked; files <=120 lines.

**Test:** `npx vitest run tests/ui/naukri.test.tsx`
