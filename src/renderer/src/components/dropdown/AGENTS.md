# Dropdown (renderer/components/dropdown)

**Purpose:** The one top-bar dropdown every selector uses (Void, Galaxy ... Planet, Observatory, People, Mode, Company, Cards mode, Countries, Domains), so they look and behave the same.

**Interface:** `Dropdown` (button + menu, menu is a render function that gets `close`), `DropdownItem` (a choice: tick, pending spinner, disabled), `useDropdown` (open state, click outside, Escape, Arrow keys; for triggers that are not the standard button, like the round Void), `SlotFade` (fades a conditional button in).

**Rules:** keep today's class names (`cosmic-navbar-*`) and test ids; the menu is not mounted while closed; the fade is CSS only (`17-nav-mode.css`); never copy the open/close effect into a component again.

**Test:** `npx vitest run tests/ui/dropdown.test.tsx`
