# naukri (suite)

**Purpose:** The Naukri portal as its own suite: a Jobs page (the newest saved jobs as cards, with filters and times) and a Control panel (searches, schedule, logs, permissions). Data comes from `window.api.naukri` (main/naukri); the page parser lives in `../sites/naukri`.

**Public API:** `renderer/index.ts` (the two screens).

**Rules:** import only this folder, `shared-jobportal`, `src/components` (through its index) and `src/shared`; no sibling suite or `src/main`; read-only toward Naukri; apply is off until the person turns it on and always needs their approval; every file <=120 lines.

**Test:** `npx vitest run tests/ui/naukri.test.tsx tests/unit/naukri-service.test.ts`
