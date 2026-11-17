# control-sidebar (split of PlatformControlSidebar)

**Purpose:** The pieces of the platform control page (Slack, Teams, WhatsApp): state hooks, handlers, resize logic and one file per block.

**Interface:** `../PlatformControlSidebar.tsx` calls `useControlState`, `useControlActions` and `useResize` once and draws the blocks with `s` (state) and `a` (actions). Outside code imports only `index.ts`.

**Rules:** state lives in `use-*` hooks; handlers in `use-control-actions.ts`; blocks only draw; every file stays at 120 lines or fewer; keep inline styles and texts identical to the old single file.

**Test:** `npx vitest run tests/ui/control-page tests/architecture`.
