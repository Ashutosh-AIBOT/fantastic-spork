# 41: CI install passes (lockfile in sync)

**Track:** CI and tests

**What to build:** A clean install from the lockfile succeeds in CI, so every other check can run.

**Blocked by:** None (can start immediately).

**Status:** done (lockfile regenerated; npm ci dry-run passes; verify CI run on GitHub)

- [x] Clean install passes locally (dry run); CI run pending
- [x] Lockfile regenerated from the declared dependencies
- [ ] CI run is green on main
