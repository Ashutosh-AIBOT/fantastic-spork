# F02: Site suite manifest, registry and URL matching

**What to build:** A suite is described by one small manifest (id, name, icon, url patterns, capabilities). A registry lists suites and answers "which suite owns this URL?". Adding a suite for a new website needs only a manifest.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Manifest type and validator
- [ ] Registry with register/list/match
- [ ] Built-in manifests for Slack, Teams, WhatsApp, AgentWork
- [ ] A made-up custom suite registers and matches in a test
- [ ] Docs and template explain how to add a suite
