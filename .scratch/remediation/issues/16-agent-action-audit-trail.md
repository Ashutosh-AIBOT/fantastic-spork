# 16: Every agent action leaves an audit record

**Track:** Agent safety

**What to build:** Each agent-initiated send, read or delegation records who asked, which agent acted, target, outcome and timestamp in a durable, tamper-evident log.

**Blocked by:** #17

**Status:** ready-for-agent

- [ ] Every agent send has a matching audit entry
- [ ] Entries survive restart and are viewable
- [ ] Failed and blocked actions are recorded too
