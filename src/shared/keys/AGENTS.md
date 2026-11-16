# Keys (shared)

**Purpose:** The one rule for which API key an agent uses: the tab's key first, then the project card's key, then the global key. The UI shows which level is in effect.

**Interface:** `resolveKeyLevel({ tab, card, global })` returns `{ level, key }`; `KEY_LEVEL_LABEL`. Import from `shared/keys`.

**Rules:** blank or whitespace-only values count as not set; the raw key never goes to the renderer (only a mask); no Electron, no DOM; nothing is hard-coded.

**Test:** `npx vitest run tests/unit/keys`.
