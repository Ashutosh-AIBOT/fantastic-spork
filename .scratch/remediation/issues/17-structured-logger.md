# 17: One structured logger with levels, correlation ids and redaction

**Track:** Observability

**What to build:** All main and renderer code logs through one logger that emits structured records with level, scope, profile/card ids and a correlation id, and strips secrets automatically.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Single logging entry point for main and renderer
- [ ] Correlation id follows a request across processes
- [ ] Secrets are redacted before anything is written
