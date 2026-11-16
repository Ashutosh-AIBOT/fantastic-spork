# 03: Privileged IPC only accepts trusted senders

**Track:** Security

**What to build:** Every privileged IPC channel verifies the sender frame belongs to the app shell, so a card page or injected frame cannot invoke it.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Calls from non-shell frames are rejected and logged
- [ ] All channels go through one shared check
- [ ] Parity test lists any channel missing the check
