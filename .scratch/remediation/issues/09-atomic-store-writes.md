# 09: Stores write atomically with a backup

**Track:** Data safety

**What to build:** Every JSON store writes via temp-file-then-rename and keeps the last good copy, so a crash or power loss never leaves a half-written or empty file.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] A simulated crash mid-write leaves the previous file intact
- [ ] A corrupt file falls back to the backup with a logged warning
- [ ] All stores use the same write helper
