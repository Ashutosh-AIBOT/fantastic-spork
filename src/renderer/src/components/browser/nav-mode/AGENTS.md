# Navbar modes (renderer/components/browser/nav-mode)

**Purpose:** The first two buttons of the top navbar: the Home / Company switch and, in Company mode, the company dropdown. The profile and card dropdowns after them are unchanged, except that the card dropdown lists cards in sections by type. Also the Home screen message.

**Interface:** `NavModeButton`, `CompanyButton`, `HomeMessage`. The mode lives in `lib/nav-mode.ts`; sections come from `shared/company-tree.ts` (`groupCardsByType`); company filtering from `shared/company-scope.ts`.

**Rules:** Cards, profiles, working spaces and sidebars show only on Earth › Planet People (`useHomeView` in `lib/cosmos.ts` decides); anywhere else the Home view shows a Coming soon page. Four buttons in Company mode: mode, company, profile, card. Home shows only the mode button (no company, profile or card selectors, no sidebars). The buttons only call the existing selection handlers.

**Test:** `npx vitest run tests/ui/nav-mode tests/unit/company-tree.test.ts tests/unit/nav-mode.test.ts`.

**Dropdowns:** every top-bar dropdown here is built on `components/dropdown` (`Dropdown`, `DropdownItem`, `useDropdown`); never copy the open/close effect. Choosing a place (Observatory) or a mode (Home / Working Space / My Companies) goes through `lib/switch.ts` `switchTo`: the data is read first and the label, buttons and page change in the same moment (the clicked item shows a spinner meanwhile). Buttons that come and go are wrapped in `SlotFade`.
