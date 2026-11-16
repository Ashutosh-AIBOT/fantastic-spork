# 27: Security events are logged as their own stream

**Track:** Observability

**What to build:** Blocked navigations, denied permissions and rejected IPC calls are written to a dedicated security log stream.

**Blocked by:** #03, #06

**Status:** ready-for-agent

- [ ] Each blocked or denied action creates a record
- [ ] Stream is separate and retained longer
- [ ] Records include source and target
