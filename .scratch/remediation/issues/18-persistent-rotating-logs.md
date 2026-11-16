# 18: Logs persist to rotating files per scope

**Track:** Observability

**What to build:** Logs are written to size- and age-limited rotating files, separated by scope (app, project, security, agent), and survive restarts.

**Blocked by:** #17

**Status:** ready-for-agent

- [ ] Files rotate and old ones are pruned
- [ ] Per-project logs are separated
- [ ] Disk use is bounded and tested
