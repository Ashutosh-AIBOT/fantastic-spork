# Hub screens (src/hubs/ui)

**Purpose:** The screens for collection hubs: a list of the company's hubs, a create form, and a hub page with Members, Hub agent, Shared tasks, Permissions and Activity.

**Interface:** `index.ts` exports `HubsModal({ open, onClose, companyId, readOnly })`. All data comes from `window.api.hubs`; the rules run in main.

**Rules:** state lives in `use-hubs.ts`; tabs only draw; every empty state says what is missing; the Observer (`readOnly`) sees everything and changes nothing; the Hub agent tab says plainly that it is not built yet.

**Test:** `npx vitest run tests/ui/hubs`.
