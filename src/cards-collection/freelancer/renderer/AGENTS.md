# Freelancer card screens (renderer)

**Purpose:** All screens of the freelancer project card: dashboard, workspace, chat, settings, add-account flows.

**Interface:** `index.ts` is the only door; the app shell imports screens from there.

**Rules:** keep files small; state in hooks, screens only draw; outside code imports only the door.

**Test:** `npx vitest run tests/ui`.
