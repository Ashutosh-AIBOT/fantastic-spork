# 02: Sandbox and context isolation on every web surface

**Track:** Security

**What to build:** Every window and card view runs sandboxed with context isolation and node integration off, with a test that fails if any surface regresses.

**Blocked by:** #01

**Status:** ready-for-agent

- [ ] No surface runs with node integration or without isolation
- [ ] A guard test enumerates all view creation sites
- [ ] App still works end to end for Slack/Teams/WhatsApp
