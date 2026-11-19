# System (main)

**Purpose:** The users the system makes itself. Domains-Lord has 13 workspaces (the 12 groups of domains and Trending); each domain has one card for every section of its websites. Cards are found by id (`sys-NNN-<section>`) by the same screens as any card (Add Power's websites, what's new, the agent), so nothing about the normal cards, profiles or companies changes.

**Interface:** `createSystem(userData)` gives `{ cards, tree }`; `buildSystemData()` builds the tree from the sources; `createSystemCards` keeps the saved choices in `userData/system.json`.

**Rules:** a card's websites are on by default and only a person's change is saved; the system cards are never created, renamed or deleted by a person (there is no handler for it); a domain or group switch on a card means all the websites of its section.

**Test:** `npx vitest run tests/unit/system`.
