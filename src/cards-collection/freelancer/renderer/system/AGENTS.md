# Domain Scrapper content (card screens)

**Purpose:** The middle of a Domain Scrapper card (the cards the system made for Domains-Lord: one section of one knowledge domain), shown in the same cockpit as Freelancer. Dashboard = what is new from its websites plus the websites with their own switches; Talk to Project AI = ask about what the card follows; settings = read them now and switch each website. No chat apps, no Google sign-in.

**Interface:** `DomainScrapperContent({ project, openGroup })`, used by `WorkspaceContent` when `project.cardType === 'domain_scraper'`; the Dashboard (numbers, boards and a tile for each website) and the Talk to Project AI chat.

**Rules:**
- The card, its workspace and its profile are stored by main (`main/system/seed.ts`); nobody creates, renames, moves or deletes them, so there are no such buttons here.
- The screens are the ones Add Power uses (`add-power`: websites with switches, what's new, the agent); a system card is found by its id (`sys-NNN-...`).
- Nothing shows as changed until the app confirms it.

**Test:** `npx vitest run tests/ui/domain-scrapper-content.test.tsx tests/unit/system`.
