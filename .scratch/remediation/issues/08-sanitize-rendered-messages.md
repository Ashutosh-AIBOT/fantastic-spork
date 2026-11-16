# 08: Rendered message content cannot execute script

**Track:** Security

**What to build:** Message text, link previews, and agent output from any platform are rendered through one safe path so injected markup or script never runs in the app shell.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Hostile markup in a message renders inert
- [ ] All message renderers share one sanitizing path
- [ ] Tests cover script, event-handler and javascript: URL payloads
