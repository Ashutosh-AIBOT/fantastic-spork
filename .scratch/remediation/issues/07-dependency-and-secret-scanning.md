# 07: Automated dependency and secret scanning in CI

**Track:** Security

**What to build:** CI scans dependencies for known vulnerabilities and the repo history/diff for committed secrets, failing on high-severity findings.

**Blocked by:** #41

**Status:** ready-for-agent

- [ ] Scan runs on every pull request
- [ ] High-severity findings fail the build
- [ ] Documented way to accept a reviewed exception
