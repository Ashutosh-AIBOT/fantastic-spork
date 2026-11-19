# Add Power page (card screens)

**Purpose:** The dedicated page where a card switches powers on or off. It shows the folders of `src/All-Scrapping` as a tree, the way they are on the disk (suites-collection, domains-scrapper, tester-website-scrapers, world-leaders), and what is inside the folder you pick. It is not part of the project settings.

**Interface:** `AddPowerPage({ project })`, opened from the Add Power buttons (right rail, sidebar header, the locked note) through the app's Add Power window.

**Rules:**
- The tree is read from the disk by `scripts/gen-all-scrapping.mjs` (`All-Scrapping/tree.generated.json`): a new folder or suite appears here after running it; nothing is typed by hand.
- A power is a suite (its folder name is its id), a domain (`domain-NNN`) or a field of world leaders (`leaders-<field>`); only those folders have a switch.
- Nothing shows as changed until the app confirms it; after a change the card is reloaded so every screen follows at once.

- Websites: a group page lists its domains and a domain page lists its websites, each with a switch (three-state on groups and domains). The rules are `shared/scraping`; `scope-api.ts` points the same screens at a card (Add Power) or at the whole app (Settings → Domain scrapers).

**Test:** `npx vitest run tests/ui/powers tests/unit/all-scrapping.test.ts`.
