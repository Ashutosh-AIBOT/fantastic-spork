# 26: Auth and session events are logged

**Track:** Observability

**What to build:** Logins, logouts, token refreshes, expired sessions and credential extraction results are logged without exposing credentials.

**Blocked by:** #17

**Status:** ready-for-agent

- [ ] Each auth state change recorded
- [ ] Expiry is distinguishable from failure
- [ ] No credentials in the record
