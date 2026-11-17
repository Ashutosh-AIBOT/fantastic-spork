# whatsapp suite: renderer

**Purpose:** The screens of the whatsapp suite that the rest of the app shows (control panels and tabs).

**Public API:** everything exported by `renderer/index.ts`; outside code imports the screens only through it. The control page lives in `control-page/` (own AGENTS.md); rail slot pages in `slots/`.

**Rules:**
- Talk to the app only through `window.api`; never import the shell's main code.
- Existing files over 120 lines are grandfathered and may only shrink; new files stay <= 120 lines.

**Test:** `npx vitest run tests/ui`
