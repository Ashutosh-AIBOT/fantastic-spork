# naukri / main

**Purpose:** The Naukri suite's brain, with no Electron: `service.ts` keeps the saved jobs (scored for the person's profile), the run log, the schedule, the stats and what the person applied to; `settings.ts` cleans settings and builds the search address; `agent.ts` and `agent-answers.ts` are the Naukri agent that answers from the saved jobs (and the person's own AI when set).

**Interface:** `index.ts` of the suite; the thin Electron wiring is `src/main/naukri`.

**Rules:**
- No Electron, no network of its own (the page reader is injected); read-only toward Naukri; slow; a check or block stops a run and is never bypassed.
- The agent never applies and never opens Naukri; it counts what the person says they applied to.
- Files <=120 lines.

**Test:** `npx vitest run tests/unit/naukri-service.test.ts tests/unit/naukri-agent.test.ts`
