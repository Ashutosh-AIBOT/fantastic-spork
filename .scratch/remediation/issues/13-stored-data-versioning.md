# 13: Versioned stored-data schemas with migrations

**Track:** Data safety

**What to build:** Each store records a schema version and runs ordered, tested migrations on load, so upgrades never corrupt or discard user data.

**Blocked by:** #09

**Status:** ready-for-agent

- [ ] Each store has a version field
- [ ] Migration runs once, is idempotent and backed up first
- [ ] Tests cover upgrade from every previous shipped shape
