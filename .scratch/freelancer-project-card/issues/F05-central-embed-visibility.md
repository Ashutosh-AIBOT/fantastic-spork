# F05: One owner for native page visibility

**What to build:** Native pages never paint over modals, menus or pages the user opens. A single controller decides visibility from the list of open overlays; call sites stop managing it themselves.

**Blocked by:** None (can start immediately).

**Status:** done for detection and hiding (DOM overlay watcher feeds the existing embed logic; re-asserts hidden while an overlay is open). Follow-up: remove the ~40 ad hoc setEmbedVisible call sites. Needs a visual check in the running app.

- [x] Any open dialog hides the native page
- [x] Closing the last overlay restores it exactly once
- [x] Two overlapping overlays keep it hidden until both close
- [x] Pure controller with unit tests; app wired to it
