# Add Platform page (renderer/components/dashboard/add-platform)

**Purpose:** The full-screen page for adding platforms, presets and links to profiles and cards.

**Interface:** `AddPlatformPage` (one level up) calls `useAddPlatformState` once and gives `c` to the nav and one section per mode (observer, global, individual).

**Rules:** state and handlers live in `useAddPlatformState.ts`; sections and blocks only draw; the platform list and preset links are data in `platform-data.ts`; blocks over 200 lines split.

**Test:** `npx vitest run tests/ui`.
