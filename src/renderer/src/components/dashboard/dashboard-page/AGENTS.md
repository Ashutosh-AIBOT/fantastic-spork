# Card dashboard (renderer/components/dashboard/dashboard-page)

**Purpose:** The dashboard page of a card: number tiles, situation, activity, attention, client ask.

**Interface:** `DashboardPage` (one level up) calls `useDashboardData` once and hands the result `d` to `KpiTiles`, `MainColumn` and `RailColumn`.

**Rules:** all computing and state is in `use-dashboard-data.ts`; sections only draw; labels and formatters live in `format.ts`, small visuals in `widgets.tsx`; a section over 200 lines splits into its own file.

**Test:** `npx vitest run tests/ui`.
