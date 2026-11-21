# System (main)

**Purpose:** The users the system makes itself. Domains-Lord has 13 workspaces (the 12 groups of domains and Trending); each domain has one card for every section of its websites. Cards are found by id (`sys-NNN-<section>`) by the same screens as any card (Add Power's websites, what's new, the agent), so nothing about the normal cards, profiles or companies changes.

**Interface:** `createSystem(userData)` gives `{ cards, tree }`; `buildSystemData()` builds the tree from the sources; `createSystemCards` keeps the saved choices in `userData/system.json`.

**Rules:** a card's websites are on by default and only a person's change is saved; the system cards are never created, renamed or deleted by a person (there is no handler for it); a domain or group switch on a card means all the websites of its section.

**Test:** `npx vitest run tests/unit/system`.

**Worlds:** `main/world.ts` holds which world is chosen (`earth`, `system`, `void-plans`). The scoped stores list one world only: the system's items by their `sys-` id, Voids Plans' workspaces by a `vp-` id (its profiles and cards by the workspace they are in), everything else is Earthly Being. People are split the same way (`PeopleStore`, `world: 'void-plans'`): Voids Plans lists none of Earthly Being's accounts, only the ones made inside it, one by one with Create account. The first-time welcome steps never run in Voids Plans. The shared catalogs (Add Power, domains, countries) are the same in all worlds. The renderer tells main over `collections.setWorld`.

## World Leaders (second user)
- `leaders-tree.ts` builds its tree from `resources/world-leaders.json` and the sources: a workspace for each field, a profile for each person (named as the person), five cards for each person. A person is a domain numbered from 1000 (the number inside each source id), so their websites are switched and scheduled like any other.
- Ids: workspaces `sys-co-wl-NN`, profiles `sys-pr-wl-NNNN`, observers `sys-ob-wl-NN`, cards `sys-NNNN-<section>`. `world.ts` shows only the chosen user's items (`systemUserOf`); the renderer chooses with `chooseSystemUser`.
- The data is made by `node scripts/enrich-leaders.mjs --field=<field>` (Wikidata and Wikipedia, public and sourced facts only) and `node scripts/add-leader-sources.mjs`; the readers are in `src/All-Scrapping/shared-leader-readers`.
