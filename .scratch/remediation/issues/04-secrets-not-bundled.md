# 04: Secrets stay out of the packaged app and repo

**Track:** Security

**What to build:** The environment file is never packaged or committed, and runtime secrets (API keys, tokens) live in the OS credential store, not in plain JSON or the bundle.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Packaged output contains no .env or key material
- [ ] Keys read from the OS credential store with a clear first-run prompt
- [ ] Test or script fails the build if a secret pattern is bundled
