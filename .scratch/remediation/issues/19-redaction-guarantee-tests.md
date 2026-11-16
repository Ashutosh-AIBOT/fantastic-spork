# 19: Tests that prove logs never contain secrets

**Track:** Observability

**What to build:** A test suite feeds realistic tokens, cookies, keys and message bodies through every logging path and asserts none appear in output.

**Blocked by:** #17

**Status:** ready-for-agent

- [ ] Tokens and cookies never appear in log output
- [ ] Message bodies are not logged at default level
- [ ] Suite runs in CI
