# 05: No default admin credentials or open admin mode

**Track:** Security

**What to build:** First run asks the user to create their own admin secret; there is no built-in default, and admin-only actions stay locked until that is done.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] No default credential exists in code or config
- [ ] Admin actions are denied before setup
- [ ] First-run setup flow covered by a test
