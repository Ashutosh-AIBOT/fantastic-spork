# F09: Agent schedule command applies to every source and says what it did

**What to build:** The agent's "schedule every N" updates all enabled sources of the card (Slack, Teams, WhatsApp), validates the interval, and reports exactly what changed.

**Blocked by:** F08

**Status:** done: all enabled sources, snaps to offered intervals, refuses others with a hint, reports real failures

- [x] All enabled sources updated
- [x] Invalid or too-small intervals refused with the allowed values
- [x] Reply lists sources changed
- [x] Tests for the action engine
