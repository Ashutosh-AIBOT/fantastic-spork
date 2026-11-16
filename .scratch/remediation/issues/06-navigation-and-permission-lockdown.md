# 06: Lock down navigation, popups and web permission requests

**Track:** Security

**What to build:** Card pages cannot open arbitrary windows, navigate the shell, or silently get camera/mic/location/notification permissions; each decision is explicit and logged.

**Blocked by:** #01

**Status:** ready-for-agent

- [ ] Unexpected navigation and popups are blocked or routed to the system browser
- [ ] Permission requests follow an allowlist per platform
- [ ] Each denial is logged as a security event
