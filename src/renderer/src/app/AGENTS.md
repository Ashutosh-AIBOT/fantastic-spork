# App shell (renderer/app)

**Purpose:** The root screen: topbar, body (sidebars and view router), modals, toast.

**Interface:** `App.tsx` calls `useApp` once (state first, then layout built from it) and draws `AppTopbar`, `AppBody` and `AppModals`.

**Rules:** state and effects live in `use-app-state.tsx` and `use-app-layout.tsx`; the three blocks only draw; add a new dialog by adding its flag to the state hook and a line in `AppModals`.

**Test:** `npx vitest run tests/ui`.
