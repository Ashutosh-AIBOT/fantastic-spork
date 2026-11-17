# Workspace sidebar (renderer/components/dashboard/workspace-sidebar)

**Purpose:** The left navigation of a card: info rows, Slack accounts and connectors, Xomni, plain rows.

**Interface:** `WorkspaceSidebar` (one level up) calls `useWorkspaceSidebarData` once and gives the result `d` to a section per nav key.

**Rules:** card state is in `use-sidebar-card-state.ts`, lists in `use-sidebar-lists.ts`; sections only draw; shared row pieces are in `parts.tsx`; a section over 200 lines splits into groups.

**Test:** `npx vitest run tests/ui`.
