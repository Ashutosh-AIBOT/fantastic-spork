# F04: Opening a matching URL switches on that suite's controls

**What to build:** When a tab's address matches a registered suite, the card shows that suite's controls (control button, agent control, split where supported). AgentWork opens its control panel.

**Blocked by:** F02

**Status:** done for AgentWork and any panel suite (preset tab, own link, typed address). Chat-platform addresses typed in a plain browser tab keep today's behaviour (needs a source to scope; follow-up).

- [x] Typing or opening an AgentWork address in a tab identifies the AgentWork suite
- [x] Slack, Teams, WhatsApp addresses identify their suites
- [x] Unmatched addresses behave exactly as today
- [x] Tests for the match and the control mapping
