# 42: Typecheck, tests and architecture checks run on every PR

**Track:** CI and tests

**What to build:** CI runs typecheck, the full test suite and the architecture guards on every pull request and blocks merging on failure.

**Blocked by:** #41

**Status:** ready-for-agent

- [ ] All three checks run per PR
- [ ] Failure blocks merge
- [ ] Run time is reasonable and cached
