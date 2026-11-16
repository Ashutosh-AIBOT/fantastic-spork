# 39: In-memory caches have bounds

**Track:** Scale

**What to build:** Every in-memory cache and store has a size or age limit so long sessions do not grow without bound.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Each cache has a documented limit
- [ ] Eviction covered by tests
- [ ] Memory stays flat in a long soak run
