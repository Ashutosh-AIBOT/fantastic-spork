# whatsapp suite: main

**Purpose:** The main-process side of the whatsapp suite: reading messages from the whatsapp page and posting through it (reader), and the platform adapter the app's sync and dispatch use (platform).

**Public API:** nothing is imported from here directly; the suite door `../index.ts` exports the reader view and the platform suite.

**Rules:**
- Outside code imports the suite only through its door.
- No fabricated messages: if the page cannot be read, say so.
- Existing files over 120 lines are grandfathered and may only shrink; new files stay <= 120 lines.

**Test:** `npx vitest run tests/unit/whatsapp-reader.test.ts tests/unit/whatsapp-normalizer.test.ts`
