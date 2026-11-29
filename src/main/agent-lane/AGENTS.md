# Agent lane (main/agent-lane)

**Purpose:** lets an agent improve this app's code safely (docs/superpowers/specs/2026-11-29-agent-self-improvement-lane-design.md). The agent only edits files in a separate git worktree on its own branch. This module checks the change and commits it locally. **The owner merges. This code can never push, merge or check out** (`git.ts` refuses those subcommands).

**Rules:** the policy file `agent-lane.policy.json` (repo root, protected) lists allowed and denied paths and limits. Gates, in order: file count, size, paths (deny wins; no `..`, absolute paths or symlinks), protected-file hashes, secrets, no skipped/deleted tests, a test for changed source, typecheck, full tests (count may not drop), reviewer verdict. Only then the local commit.

**Never run from here:** `npm run build|start|dev`, eslint (a malware loader was found there). Checks are typecheck and vitest only.

**Status:** G1 (policy, gates, local commit) and G2 (`runner.ts`: ticket → agent edits → gates → retry up to 3) are built and tested with a fake agent and real temporary git repos. The approval tickets and review page (G3) are not built, and nothing in the app calls this module yet.
