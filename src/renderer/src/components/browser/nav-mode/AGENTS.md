# Navbar modes (renderer/components/browser/nav-mode)

**Purpose:** The two buttons at the left of the top navbar: the Home / Company switch and, in Company mode, the company picker (company, profiles, cards by type). Also the Home screen message.

**Interface:** `NavModeButton`, `CompanyPicker({ ... })`, `HomeMessage`. The mode itself lives in `lib/nav-mode.ts`; the picker's data comes from `shared/company-tree.ts`.

**Rules:** Home shows nothing about companies (no picker, no profile or card selectors, no sidebars); the picker only calls the existing selection handlers, it never changes data; the Observer is listed read-only; every empty state says what is missing.

**Test:** `npx vitest run tests/ui/nav-mode tests/unit/company-tree.test.ts tests/unit/nav-mode.test.ts`.
