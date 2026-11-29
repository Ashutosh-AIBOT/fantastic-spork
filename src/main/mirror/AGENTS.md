# main / mirror

**Purpose:** Orbit Mirror. Once a day (after 23:30, or the next morning if the laptop was off) and on request, it looks at one person's day: a digest built from the activity logs and the work journal WITHOUT any AI, findings by rule (repeated errors with time and card, idle gaps, slow actions, window changes, open tasks), optionally ONE agent call for a summary and advice, and a list of improvements with a status that survives from day to day.

**Interface:** `registerMirror(deps)`, `mirror()`, `eventsOf(personId, day)`, `watchWindowEvents(win)` from `main/mirror`. Pure parts: `shared/mirror.ts` (`buildDigest`, `findingsOf`, `mergeImprovements`).

**Rules:**
- The digest is local and costs no tokens; the agent reads only the digest (a few KB), never the raw logs. Any failure of the agent keeps the rule result.
- An improvement already in the list in ANY state (new, doing, done, ignored) is never added again, so what was done is not suggested twice. Every change records who and when.
- Days are LOCAL days. Typed text is never in the logs (the activity store records only that a field was edited).
- Window changes (minimise, maximise, restore, full screen) are logged with their real time as `window: …` lines on the `app` card.
- Agents get `analysis_*` MCP tools; they can mark advice done with a note but cannot delete anything.

**Test:** `npx vitest run tests/unit/mirror.test.ts tests/ui/mirror.test.tsx`

**Digest additions (B-07):** `agents` is keyed by the real agent name (MCP caller, or `ask-xomni` for card chat); `agentActs` = who did what (tool, times, hours, failures); `triggers` = what started runs (`schedule`, `scraper-read-now`, `scraper-run`). The events come from `card-activity/system-events.ts` (`logAgentCall`, `logTrigger`); see `docs/superpowers/specs/2026-11-29-event-coverage.md`.
