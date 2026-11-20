# Person Home (renderer/components/person-home)

**Purpose:** The Home screen of a person of Voids Plans: name, the shared goal (Become the Top 1 human on Earth), five stages, and 13 sections (Top-1 target, identity, story, now, money map, plans, home condition, skills, presence with up to 7 profiles, country money rules, risks, weekly rhythm, provenance).

**Interface:** `PersonHomePage({ id, name })`. The content is data: `shared/person-home.ts` (the empty template) and `shared/persons/` (one hand-written file per person; Ashutosh first).

**Rules:** nothing is invented: a value nobody gave is `null` and shows "Not provided yet"; the persons are independent of each other (no field links two people); the goal is the same for all.

**Test:** `npx vitest run tests/ui/person-home.test.tsx tests/unit/persons`
