# voidsplan

**Purpose:** The 7 hand-written people of Voids Plans and everything that belongs to each: their Home answers and history, their 8 numbered workspaces and one special Profile Home card (not listed in Working Space), 5 profiles in each, starter cards, and Company01. Basic information that does not come from a database lives here. When a database is added later, it takes over from this folder.

**Interface:** `index.ts` only: `VOIDS_PEOPLE`, `personBySlug`, `personById`, the workspace / company / profile / card lists of all people, `isFixedVoidPlans*`, `defaultsOf`, `seedEntriesOf`. One folder per person (`ashutosh`, `thiago`, `amara`, `mateo`, `liam`, `wei`, `kwame`) with a `home.ts` and an `index.ts`; `structure.ts` builds the workspaces, profiles and cards of a person from their slug; `make-home.ts` turns a short Home description into answers.

**Rules:** pure data (no electron, no node, no React), so main and the screen can both read it. Ids carry the person (`vp-<slug>-...`), which keeps every person's items apart. People are never deleted by the app; the app adds them at every start, also after a reset of its data. Things the user makes are saved in the app's data and are deleted by a reset. Everything invented is marked as fictional, and every number is an estimate.

**Test:** `npx vitest run tests/unit/persons tests/unit/system`
