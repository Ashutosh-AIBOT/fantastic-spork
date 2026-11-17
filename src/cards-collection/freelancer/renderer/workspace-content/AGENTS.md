# Workspace content (renderer/components/dashboard/workspace-content)

**Purpose:** What the centre of a card shows for the current sidebar selection: dashboard, Xomni chat, Slack views, settings, guides.

**Interface:** `WorkspaceContent` (one level up) calls `useWorkspaceContent` once, then `renderBody` picks `xomniBody`, `slackBody` or a simple page.

**Rules:** state, effects and shared pieces live in `use-workspace-content.tsx`; one file per Slack view (global, link, teams, whatsapp, auth, messages); `LinkChromeSignIn.tsx` is the website-tab "Sign in with Chrome" button (works for any link tab, names no suite); a branch file over 200 lines splits again.

**Test:** `npx vitest run tests/ui`.
