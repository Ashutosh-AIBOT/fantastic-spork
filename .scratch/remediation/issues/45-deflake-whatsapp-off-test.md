# 45: Fix the flaky multiplatform whatsapp-off test

**Track:** CI and tests

**What to build:** The intermittently failing multiplatform chat-service test is made deterministic by finding and fixing the real race.

**Blocked by:** None (can start immediately).

**Status:** done (root cause: MonitorStore.read() fired a background write that could overwrite newer data; reads no longer write)

- [x] Passes 200 repeated runs
- [x] Root cause documented in the test
- [x] No retries or skips used
