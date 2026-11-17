# Global Settings tabs (renderer/components/dashboard/settings/global)

**Purpose:** The pages of the Global Settings modal, one file per tab or card, so no screen is a thousand lines.

**Interface:** `UnifiedSettingsModal` (one level up) picks a tab; `use-settings-state.ts` holds all modal state and handlers; each tab takes `c: SettingsCtx` and reads only what it shows.

**Rules:** state and handlers live in `use-settings-state.ts`, not in tabs; a tab over 150 lines splits into cards; tabs never call each other; project-level settings are in the folder above, not here.

**Test:** `npx vitest run tests/ui` (settings, powers, activity).
