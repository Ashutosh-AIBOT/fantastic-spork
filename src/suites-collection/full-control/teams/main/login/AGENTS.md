# teams suite: main/login

**Purpose:** How a profile signs in to Microsoft Teams: the Microsoft identity sign-in inside the right-pane embed, and the page check that says the Teams app shell is really signed in.

**Public API:** `TEAMS_LOGIN` (a `PlatformLogin`, supplied by `TeamsPlatformSuite.login`) and `VERIFY_TEAMS_SESSION_SCRIPT`, exported from `index.ts` and the suite door.

**Rules:**
- The core runs the shell (in-flight guard, statuses, notifications) in `main/ipc/profiles.ipc.ts`; this folder holds only the Teams steps.
- Core things come only through the `PlatformLoginContext` the core passes in; never import `src/main/*` from here.
- Files <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/profiles-login-shell.test.ts`
