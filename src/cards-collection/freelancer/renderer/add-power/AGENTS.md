# Add Power page (card screens)

**Purpose:** The dedicated page where a card switches full-control suites on or off. It is not part of the project settings.

**Interface:** `AddPowerPage({ project })`, opened from the Add Power buttons (right rail, sidebar header, the locked note) through the app's Add Power window.

**Rules:** nothing shows as changed until the app confirms it; after a change the card is reloaded so every screen follows at once; a suite folder is listed here by the registry, never hard-coded (the 100 domains and the world-leader fields come from the generated `All-Scrapping/catalog.generated.ts`); the sections are the suite folder groups (full-control, jobportals-scrapper, ...) and a power shows only in its own group (a suite manifest names its `group`).

**Test:** `npx vitest run tests/ui/powers`.
