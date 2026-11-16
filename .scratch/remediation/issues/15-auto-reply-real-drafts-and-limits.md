# 15: Auto-reply sends real generated replies with limits and a kill switch

**Track:** Agent safety

**What to build:** Auto-reply produces a genuine model-generated reply (never a canned placeholder), respects per-channel rate limits, and can be stopped instantly from one place.

**Blocked by:** #14

**Status:** ready-for-agent

- [ ] No canned placeholder text can be sent
- [ ] Rate limit and loop-protection stop runaway replies
- [ ] A global kill switch halts all auto-reply immediately
