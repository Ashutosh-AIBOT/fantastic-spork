# slack suite: main/login

**Purpose:** How a profile signs in to Slack: Google first, Slack SSO in the docked real Chrome, then the right-pane embed.

**Public API:** `SLACK_LOGIN` (a `PlatformLogin`, supplied by `SlackPlatformSuite.login`), exported from `index.ts`.

**Rules:**
- The core runs the shell (in-flight guard, Google step, statuses, notifications) in `main/ipc/profiles.ipc.ts`; the Chrome machinery stays in core (`main/profiles/chrome-browser-auth.ts`) and is lent through `ctx.chromeLogin`.
- Core things come only through the `PlatformLoginContext` the core passes in; never import `src/main/*` from here.
- Files <= 120 lines; one job per file.

**Test:** `npx vitest run tests/unit/profiles-login-shell.test.ts`
