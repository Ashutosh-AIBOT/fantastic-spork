# 12: Views resolve only to their own card or profile

**Track:** Data safety

**What to build:** Finding the live view for a platform never falls back to another card's or profile's view, and ids match exactly rather than by substring.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Missing view returns none, not a neighbour's view
- [ ] proj-1 never matches proj-10
- [ ] The characterization tests that pinned the leak are updated deliberately
