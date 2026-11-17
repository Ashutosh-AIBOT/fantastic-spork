# Collection hubs (src/hubs)

**Purpose:** A hub joins cards of different profiles of one company into one workspace. Each card keeps its own Xomni, memory, logins and powers; the hub only routes tasks to them, and only as far as the card owner granted. This folder holds the rules and the store; screens come later.

**Interface:** `index.ts` exports `createHub`, `addMember`, `removeMember`, grant helpers, routing helpers (`checkPath`, `childDeadline`, `chunkFanOut`) and `HubStore`.

**Rules:**
- A hub holds only cards of one company (typed error `CompanyWallError`).
- A card shares nothing by default; grants are per hub and per level (`read`, `ask`, `act`), and a higher level includes the lower ones.
- The hub never touches cookies, tokens or tabs. It talks to a member card's Xomni over A2A.
- A request carries a path of addresses; a card already on the path rejects it (no cycles).
- A child deadline is the parent's minus a margin; fan-out is limited to 5 at a time.
- Files are small and pure; only `store.ts` touches the disk.

**Test:** `npx vitest run tests/unit/hubs`.
