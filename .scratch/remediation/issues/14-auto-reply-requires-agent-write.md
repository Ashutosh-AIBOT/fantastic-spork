# 14: Auto-reply cannot post without agent write permission

**Track:** Agent safety

**What to build:** A channel only receives agent or auto-reply messages when write permission is explicitly granted, matching the documented permission model; auto-reply alone is not enough.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Auto-reply without write permission never posts
- [ ] Behaviour matches the architecture decision document
- [ ] Decision-table test covers every permission combination
