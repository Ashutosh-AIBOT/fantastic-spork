# Day brain (main/day-brain)

**Purpose:** the automatic morning of the Xomni daily brain (docs/superpowers/specs/2026-11-29-xomni-daily-brain-design.md). When the owner switches it ON (default OFF), once a day at the chosen time, or at the first check after the laptop wakes, the chosen agent (Hermes by default) reads the scraped news (the digest, saved as today's context file) and drafts today's plan.

**Writes drafts only:** `~/.cosmic/day-brain/state.json`, `draft-<date>.json`, and the digest file. It never creates a schedule, runs a task or changes the laptop. The owner reads the draft in Xomni → Goals and clicks "Add to today's schedule".

**Limits:** `maxRunsPerDay` = 2 agent runs (digest + plan; the agents do not report tokens, so runs are the budget); a failed run uses the budget and is not retried the same day; the hardware guard (battery, CPU busy, low memory, disk) makes it wait; one run at a time; the check runs every 5 minutes, the first 40 s after start.

**Interface (`index.ts`):** `DayBrain` (testable with fake `ask`/`guard`/`now`), `registerDayBrain(deps)` (IPC `day-brain:state|act` + the timer; called from `laptop/index.ts`). Shared prompts and plan parsing live in `src/shared/chat-prompts.ts` and `src/shared/day-plan.ts`, the same text the chat uses.
