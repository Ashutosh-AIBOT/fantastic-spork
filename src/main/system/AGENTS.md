# System (main)

**Purpose:** The users the system makes itself. Domains-Lord has 13 workspaces (the 12 groups of domains and Trending); each domain has one card for every section of its websites. Cards are found by id (`sys-NNN-<section>`) by the same screens as any card (Add Power's websites, what's new, the agent), so nothing about the normal cards, profiles or companies changes.

**Interface:** `createSystem(userData)` gives `{ cards, tree }`; `buildSystemData()` builds the tree from the sources; `createSystemCards` keeps the saved choices in `userData/system.json`.

**Rules:** a card's websites are on by default and only a person's change is saved; the system cards are never created, renamed or deleted by a person (there is no handler for it); a domain or group switch on a card means all the websites of its section.

**Test:** `npx vitest run tests/unit/system`.

**Worlds:** `main/world.ts` holds which world is chosen (`earth`, `system`, `void-plans`). The scoped stores list one world only: the system's items by their `sys-` id, Voids Plans' workspaces by a `vp-` id (its profiles and cards by the workspace they are in), everything else is Earthly Being. The person (identity, planet, country) is the same in every world, made once: Voids Plans never asks for it again, and starts with no workspaces, which are added one by one. The shared catalogs (Add Power, domains, countries) are the same in all worlds. The renderer tells main over `collections.setWorld`.
