# 24: Agent and delegation runs are logged

**Track:** Observability

**What to build:** Each parent/child agent run logs request id, command kind, delegation hops, outcome and duration so a failed delegation can be traced end to end.

**Blocked by:** #17

**Status:** ready-for-agent

- [ ] One correlation id spans parent and child agents
- [ ] Outcome and duration logged
- [ ] Failed delegation is traceable from logs
