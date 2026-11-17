# Profile sidebar (renderer/components/profile-sidebar)

**Purpose:** The left sidebar listing profiles, their apps and workspaces, recent workspaces and the bottom action buttons.

**Interface:** `ProfileSidebar` (one level up) calls `useProfileSidebar` once and gives `c` to the email block, the new-cosmic block, the global tree and the bottom actions.

**Rules:** state lives in `use-profile-sidebar.ts`; small marks and rows are in `parts.tsx`; the tree is split into tree, item and apps list; no block over 250 lines.

**Test:** `npx vitest run tests/ui`.
