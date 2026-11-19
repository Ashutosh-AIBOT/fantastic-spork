# System page (card screens)

**Purpose:** The System page: the users the system made itself (Domains-Lord now, World Leaders later). Domains-Lord shows a workspace for each group of domains (and Trending) and, in each, one card for every section of every domain. A card has a fixed Dashboard and Agent and its websites (on by default, each with its own switch) plus one button to have the app read them.

**Interface:** `SystemPage()`, opened from the Observatory's System option and the System button, through the app's System host.

**Rules:**
- The workspaces and cards come from the system (`collections.systemTree`), never typed by hand; nobody creates, renames, moves or deletes them, so this page has no such buttons.
- The card screens are the ones Add Power uses (`add-power`: websites with switches, what's new, the agent); a system card is found by its id, so nothing about normal cards changes.
- Nothing shows as changed until the app confirms it.

**Test:** `npx vitest run tests/ui/system-page.test.tsx tests/unit/system`.
