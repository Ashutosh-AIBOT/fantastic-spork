# F05: One owner for native page visibility

**What to build:** Native pages never paint over modals, menus or pages the user opens. A single controller decides visibility from the list of open overlays; call sites stop managing it themselves.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Any open dialog hides the native page
- [ ] Closing the last overlay restores it exactly once
- [ ] Two overlapping overlays keep it hidden until both close
- [ ] Pure controller with unit tests; app wired to it
