# 01: Third-party card pages get no privileged bridge

**Track:** Security

**What to build:** Pages loaded inside a card (Slack, Teams, WhatsApp, any website) can no longer reach the app's privileged preload API. A hostile or compromised page cannot call into the main process.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] A card page cannot see any app-exposed global
- [ ] Only the app's own shell windows get the privileged bridge
- [ ] Test proves a card view is created without the bridge
