# 38: Card views load lazily and are capped

**Track:** Scale

**What to build:** Only visible or recently used cards keep a live web view; idle ones are suspended and restored on demand without logging the user out.

**Blocked by:** #12

**Status:** ready-for-agent

- [ ] Idle views are suspended and restored
- [ ] Session partitions are untouched
- [ ] Cap is configurable and tested
