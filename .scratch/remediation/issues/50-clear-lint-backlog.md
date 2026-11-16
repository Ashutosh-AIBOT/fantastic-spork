# 50: Clear the lint backlog and make lint blocking again

**Track:** CI and tests

**What to build:** The linter currently reports hundreds of errors (mostly missing return types, explicit any, and formatting in older files and tests). Bring it to zero errors in small safe slices and then make lint a required CI check again.

**Blocked by:** #41

**Status:** ready-for-agent

- [ ] Lint errors reduced to zero without disabling rules wholesale
- [ ] Formatting applied in a separate mechanical commit
- [ ] CI lint step made blocking again (remove the non-blocking marker)
- [ ] Linter run only after the machine is confirmed clean (see security note in memory)
