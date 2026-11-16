# 10: Profile company membership survives a restart

**Track:** Data safety

**What to build:** A profile's company is saved and restored, so profiles never silently lose their company after the app restarts.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Restart keeps the company on every profile
- [ ] The existing expected-failure characterization test is flipped to a normal passing test
- [ ] Old files without a company load safely
