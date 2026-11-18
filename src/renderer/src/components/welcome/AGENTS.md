# Welcome (renderer/components/welcome)

**Purpose:** The full-page welcome for a new member: Your place (galaxy to planet) → Your identity → first working space (name only) → first profile (Global / Individual / both, skippable) → AI key (optional) → Ready.

**Interface:** `WelcomePage`, `useWelcomeStep`, `useWelcomeUi`, `stepOf`. Import from `components/welcome`.

**Rules:** the current step is worked out from what exists (a person, a working space, a profile), never from a saved flag, so it resumes where it stopped; the page shows only while a step is open; the only things saved are what the person typed; the planet rule (`lifeOf`) comes from `shared/cosmos.json` and is checked again in main; no names or sample values in code; every file <=120 lines.

**Test:** `npx vitest run tests/ui/welcome.test.tsx`
