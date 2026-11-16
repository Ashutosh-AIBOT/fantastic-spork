# 45: Fix the flaky multiplatform whatsapp-off test

**Track:** CI and tests

**What to build:** The intermittently failing multiplatform chat-service test is made deterministic by finding and fixing the real race.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Passes 200 repeated runs
- [ ] Root cause documented in the test
- [ ] No retries or skips used
