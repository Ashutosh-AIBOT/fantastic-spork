# 37: Delta store compaction

**Track:** Scale

**What to build:** The message delta store compacts old data on a schedule so disk use and startup time stay bounded.

**Blocked by:** #09

**Status:** ready-for-agent

- [ ] Compaction never loses a message
- [ ] Disk use bounded after compaction
- [ ] Startup time measured before and after
