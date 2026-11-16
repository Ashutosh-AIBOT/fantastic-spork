# 25: IPC errors and renderer crashes are captured

**Track:** Observability

**What to build:** Unhandled IPC errors, renderer and view crashes, and unhandled promise rejections are captured with context and surfaced instead of vanishing.

**Blocked by:** #17

**Status:** ready-for-agent

- [ ] Crashes and rejections are logged with context
- [ ] User sees a recoverable message, not a blank area
- [ ] Test simulates a crashed view
