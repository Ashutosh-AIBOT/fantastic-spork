# F02: Site suite manifest, registry and URL matching

**What to build:** A suite is described by one small manifest (id, name, icon, url patterns, capabilities). A registry lists suites and answers "which suite owns this URL?". Adding a suite for a new website needs only a manifest.

**Blocked by:** None (can start immediately).

**Status:** done: src/shared/suites (manifest, validator, matcher, registry, 4 built-ins, example)

- [x] Manifest type and validator
- [x] Registry with register/list/match
- [x] Built-in manifests for Slack, Teams, WhatsApp, AgentWork
- [x] A made-up custom suite registers and matches in a test
- [x] Docs and template explain how to add a suite
