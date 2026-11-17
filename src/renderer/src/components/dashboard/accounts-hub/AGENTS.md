# Accounts hub (renderer/components/dashboard/accounts-hub)

**Purpose:** The accounts management modal: observer view, global accounts, and a profile's workspace with its project cards.

**Interface:** `AccountsManagementModal` (one level up) calls `useAccountsHub` once and gives `c` to the header, the nav and one view per mode.

**Rules:** state and handlers live in `useAccountsHub.ts`; views and bars only draw; a block over 200 lines splits again.

**Test:** `npx vitest run tests/ui`.
