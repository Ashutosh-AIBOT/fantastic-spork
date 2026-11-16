# F10: Schedules verified end to end

**What to build:** Tests prove a schedule set manually and a schedule set by the agent both cause scrapes at the right times, survive a restart and show in the run list.

**Blocked by:** F08, F09

**Status:** done: fake-clock e2e through the real store and a restart, manual and agent

- [x] Fake-clock tests cover manual and agent paths
- [x] Restart keeps schedule and last run
- [x] Run list shows each scheduled run
