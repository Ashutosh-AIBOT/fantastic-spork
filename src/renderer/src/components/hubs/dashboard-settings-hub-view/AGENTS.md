# dashboard-settings-hub-view (split of one large screen)

**Purpose:** The pieces of one screen that used to live in a single large file: its state hook, shared parts and one file per block.

**Interface:** the screen file one level up calls the `use*` hook once and draws the blocks with `c`.

**Rules:** state and handlers live in the hook; blocks only draw; a block over 200 lines splits again; keep the shared parts in `parts.tsx`.

**Test:** `npx vitest run tests/ui`.
