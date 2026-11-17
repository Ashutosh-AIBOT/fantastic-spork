# Workspace control modal (renderer/components/dashboard/control-modal)

**Purpose:** Per-source control: which channels the dashboard scrapes and the agent reads, writes or auto-replies to; schedule and engine; run logs.

**Interface:** `WorkspaceControlModal` (one level up) calls `useControlModal` once and gives `c` to the header, the nav and one tab per mode.

**Rules:** state, handlers and save calls live in `useControlModal.tsx`; tabs and blocks only draw; permissions toggles stay in the hook so channel rules are written in one place.

**Test:** `npx vitest run tests/ui`.
