# Add Power page (card screens)

**Purpose:** The dedicated page where a card switches full-control suites on or off. It is not part of the project settings.

**Interface:** `AddPowerPage({ project })`, opened from the Add Power buttons (right rail, sidebar header, the locked note) through the app's Add Power window.

**Rules:** nothing shows as changed until the app confirms it; after a change the card is reloaded so every screen follows at once; a suite folder is listed here by the registry, never hard-coded.

**Test:** `npx vitest run tests/ui/powers`.
