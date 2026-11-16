# F08: Honour an explicitly chosen schedule interval

**What to build:** A schedule the user or the agent sets (for example every 15 minutes) is the schedule that runs. Old data without an explicit choice keeps today's behaviour.

**Blocked by:** None (can start immediately).

**Status:** done: shared effectiveIntervalMinutes; explicit mark set when a stored interval changes (store) or by the agent; legacy unmarked 15 shown as the real interval

- [x] Explicit 15 min runs every 15 min
- [x] Unset keeps today's defaults
- [x] Tests on the scheduler decision and on stored data
