# famous-richest-people

**Purpose:** Famous Richest People: People widely known as among the richest in the world (public Forbes and Bloomberg lists). No wealth figures are stored here. 33 public people, one folder each.

**Rules:**
- Only public, well-known people and public facts (name, role, country, and the short `about` summary with its source link, researched from Wikipedia by `scripts/enrich-leaders.mjs`); no private data, no wealth figures.
- Roles are as of 2025 and can change; check a current source.
- Generated from `scripts/data/world-leaders.mjs`.

**Test:** `npx vitest run tests/unit/all-scrapping.test.ts`
