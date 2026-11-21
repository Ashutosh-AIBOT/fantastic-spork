# System (shared)

**Purpose:** The users the system makes itself (Domains-Lord and World Leaders; the chosen one is shown, the other is hidden) and the shape of their workspaces and cards. Nobody creates, renames or removes them.

**Interface:** `SYSTEM_USERS`, `SystemTree`, `SystemWorkspace`, `SystemCardInfo`, `isSystemCardId`, `systemCardId`, `cleanSection`. Import from `shared/system`.

**Rules:** pure, no Electron, no DOM; a card id is `sys-<domain 3 digits>-<section slug>` and is stable (it is what the saved choices are keyed by); the lists are built in main from the sources, never typed by hand.

**Test:** `npx vitest run tests/unit/system`.
