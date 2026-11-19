# whatsapp suite: main/login

**Purpose:** How a profile signs in to WhatsApp: the QR scan inside the right-pane embed, and the page check that says the chat shell is loaded.

**Public API:** `WHATSAPP_LOGIN` (a `PlatformLogin`, supplied by `WhatsAppPlatformSuite.login`) and `VERIFY_WHATSAPP_SESSION_SCRIPT`, exported from `index.ts` and the suite door.

**Rules:**
- The core runs the shell (in-flight guard, statuses, notifications) in `main/ipc/profiles.ipc.ts`; this folder holds only the WhatsApp steps.
- Core things come only through the `PlatformLoginContext` the core passes in; never import `src/main/*` from here.
- Files <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/profiles-login-shell.test.ts`
