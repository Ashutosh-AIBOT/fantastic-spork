# 11: Company-scoped data paths and queries

**Track:** Data safety

**What to build:** Profiles, cards, sources, channels and history are stored and read per company so one company can never see or write another company's data.

**Blocked by:** #10

**Status:** ready-for-agent

- [ ] Cross-company reads return nothing by construction
- [ ] Existing single-company data migrates without loss
- [ ] Isolation tests cover list, read, write and delete
