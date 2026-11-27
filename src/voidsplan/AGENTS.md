# voidsplan

**Purpose:** The people of Voids Plans and what each starts with. Since the fresh start of 2026-11-28 there is one person, Ashutosh, who starts empty: one workspace (`vp-ashutosh-co-content`), one profile (`vp-ashutosh-pr-content-1`) and his Profile Home card (`vp-ashutosh-card-profilehome`, not listed in Working Space). Everything else he adds himself and it is saved in the app's data.

**Interface:** `index.ts` only: `VOIDS_PEOPLE`, `personBySlug`, `personById`, the workspace / company / profile / card lists, `isFixedVoidPlans*`, `isLegacyVoidPlansItem`, `RETIRED_*`, `defaultsOf`, `seedEntriesOf`. `ashutosh/` holds his `home.ts`; `structure.ts` builds a person's items from their slug (`home*Of` = the fresh-start set).

**Rules:** pure data (no electron, no node, no React), so main and the screen can both read it. Ids carry the person (`vp-<slug>-...`). People are never deleted by the app; the app adds them at every start, also after a reset of its data. The people removed on 2026-11-28 (thiago, amara, mateo, liam, wei, kwame) and the old "Ashutosh Clones" / Company01 items are retired: saved copies of them are removed at start.

**Test:** `npx vitest run tests/unit/persons tests/unit/system`
