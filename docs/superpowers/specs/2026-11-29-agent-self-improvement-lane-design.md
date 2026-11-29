# Agent self-improvement lane — design (2026-11-29)

Status: plan only, nothing built. Part of the Xomni daily-brain work (`2026-11-29-xomni-daily-brain-design.md`, stage 8). Decisions were taken by the assistant (owner: "do whatever you want, keep it proper"); each has its reason and can be changed.

## Intent
Let an agent improve this app's own code safely: it may propose and write changes on its own branch, every change must pass the tests, and the owner is the only one who ever merges. The app never merges, pushes or restarts itself.

## Goals / non-goals / anti-goals
- Goals: a separate branch per task; automatic *local* commits only after every gate passes; a review page with the diff and the gate report; a kill switch; a full audit trail.
- Non-goals: auto-merge, auto-push, auto-restart, the agent choosing its own permissions, touching the owner's running checkout.
- Anti-goals: an agent that edits its own rules, the security scanner, approvals, keys or build config; "tests pass" being treated as "correct"; unbounded token or disk use.

## The one rule that makes it safe
The agent only edits files. It has no git, no shell, no network. The lane (ordinary app code) runs the gates and makes the commit. The lane has no code path for push or merge (a test asserts it).

## Design
1. **Isolation.** A separate git worktree outside the repo folder (`~/.cosmic/agent-lane/worktree`) on a branch `agent/improve/<YYYY-MM-DD>-<slug>` cut from `main`. The owner's checkout and the running app are never touched.
2. **Policy file** `agent-lane.policy.json` in the repo (itself protected): `allow` globs (for example `src/renderer/src/components/agents/**`, `src/renderer/src/lib/**`, `tests/**`), `deny` globs (security-scanner, approvals, keys, data-vault, `scripts/**`, `package.json` and lock files, `.env*`, `init`, `eslint.config.*`, `.github/**`, the policy itself, the lane code, `.git`), limits (at most 8 files and 400 changed lines per task), no new dependency.
3. **Gates before any commit** (the lane runs them, never the agent):
   a. changed paths come from `git diff --name-only`, not from what the agent says; every path must match allow and no deny; 
   b. protected files are compared by hash;
   c. secret scan of the diff;
   d. `npm run typecheck`, the full `npx vitest run`, and the architecture tests (file size, module boundaries, design tokens). Never `npm run build/start/dev` or eslint (the repo rule: a malware loader was once found there);
   e. changed source needs a changed or added test; no skipped or deleted tests; test count may not drop;
   f. a second, separate read-only agent session reviews the diff and must say pass;
   g. only then the lane commits locally with a template message (ticket, tests run, reviewer verdict).
   A failed gate returns the failure text to the agent for at most 3 tries, then the task is dropped and logged.
4. **Tickets, approved by the owner.** Work starts only from a ticket: the owner's request in Goals mode, or a proposal from the day analysis (measured evidence attached, allowed paths listed). The owner approves the ticket in the approvals sidebar before the agent starts. At most 3 tickets a day.
5. **Review, owner merges.** A review page lists each agent branch: diff, gate report, reviewer verdict, token and time cost. The page offers "Copy merge command" and "Discard branch"; the owner runs the merge in their own terminal and restarts the app.
6. **Control.** Kill switch (default OFF) in settings; auto-off after 3 failed tasks in a row; at most 5 open agent branches; stale branches listed for cleanup; every step written to the card activity log.
7. **Which agent codes.** Claude Code or AGY, headless, with allow rules limited to edit files inside the worktree's allowed paths; shell, git and network denied.
8. **The lane tests itself.** Canary tests try denied paths, symlinks out of the worktree, `..` paths, policy edits, a push, a merge and a test-skip; all must be rejected.

## Approaches considered
A. Agent works in the live checkout and commits itself. Rejected: one mistake breaks the running app and the history.
B. Worktree + files-only agent + lane-run gates (chosen).
C. Pull-request flow on GitHub with CI. Rejected for now: the repo is private, needs network and tokens, and the owner wants a local branch.

## Stages
8a. Policy, worktree, gates and commit, driven by a hand-made patch (no agent yet), fully tested including the canary tests.
8b. Agent runner with allow rules and the retry loop.
8c. Tickets in the approvals sidebar and the review page.
8d. Day-analysis proposals become tickets.

## Honest limits
Passing tests is not proof of correct behaviour; a second model reviewing is not a human. The owner stays the last gate. The lane cannot judge how the screen looks. The repo rule against running build, start or eslint applies to the lane too.

## Left to the builder
Glob syntax details, the reviewer prompt, how tokens are counted per task, and how the review page opens a diff.
