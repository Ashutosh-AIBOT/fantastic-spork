# F09: Agent schedule command applies to every source and says what it did

**What to build:** The agent's "schedule every N" updates all enabled sources of the card (Slack, Teams, WhatsApp), validates the interval, and reports exactly what changed.

**Blocked by:** F08

**Status:** ready-for-agent

- [ ] All enabled sources updated
- [ ] Invalid or too-small intervals refused with the allowed values
- [ ] Reply lists sources changed
- [ ] Tests for the action engine
