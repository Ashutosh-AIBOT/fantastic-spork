# whatsapp suite: reader

**Purpose:** Reads the WhatsApp web page that is already signed in (messages, chats, unread) and posts a message through it. Page-injected scripts stay inside these files.

**Public API:** `WhatsAppReaderView`, exported through the suite door.

**Rules:**
- Never log message text or tokens.
- Scripts injected into the page cannot call app helpers; keep them self-contained.
- Existing files over 120 lines are grandfathered and may only shrink.

**Test:** `npx vitest run tests/unit/whatsapp-reader.test.ts`
