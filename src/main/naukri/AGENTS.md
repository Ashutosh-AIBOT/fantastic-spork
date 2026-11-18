# main / naukri

**Purpose:** The Naukri suite's brain in the main process: saved jobs with match scores, settings (search words, schedule, apply switch), a run log, one run at a time, and the scheduler step. Pages are read through the app's own browser, in the signed-in Naukri tab session when there is one.

**Interface:** `registerNaukriIpc(userData)` from `main/naukri`.

**Rules:**
- `service.ts` has no Electron (testable with a fake browser); `ipc.ts` wires it.
- Read-only toward Naukri; slow, one page at a time; a check or block stops the run and is never bypassed.
- Apply stays off until the person turns it on; this folder does not apply.

**Test:** `npx vitest run tests/unit/naukri-service.test.ts`
