# 20: Sync engine logs every cycle

**Track:** Observability

**What to build:** Each sync cycle logs start, duration, counts of new messages per platform, and failures with reason, without message content.

**Blocked by:** #17

**Status:** ready-for-agent

- [ ] Every cycle emits a start and an end record
- [ ] Failures include platform and reason
- [ ] No message content in the record
