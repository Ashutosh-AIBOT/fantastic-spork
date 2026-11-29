# main / github-sync

**Purpose:** The daily GitHub sync and cleaning. Once a day (after the push time, catching up if the laptop was off) it builds ONE FILE PER KIND PER DAY, pushes only to repos the owner approved, reads each file back from GitHub, and only then lets the local raw data of that day go. It writes a report (Xomni Work, the Profile Home morning banner and the Workspace observer strip show it).

**Interface:** `registerGithubSync(wiring)`, `githubSync()`, `readHistory(...)`, `GitHubFiles` from `main/github-sync`. Pure rules: `shared/github-sync.ts` (`partDue`, `removable`, `dayPath`, `toPublicRecord`).

**Rules:**
- OFF by default. Nothing is pushed until the owner switches it on AND approves each repo; the repos are created only on a click. Defaults: `yamiclaws/cosmic-public-data` (public), `cosmic-jobs-archive` (public, jobs and leads combined), `cosmic-private-logs` (private).
- Three classes: public data (title, short snippet, link, metadata only, plain or encrypted as chosen), private logs (activity, journal, analyses, kept chat answers; sealed with the vault key unless the owner chose plain; refused unless GitHub says the repo is private), and never-leaves (keys, tokens, passwords, cookies, resumes: not collected at all).
- Retention: related jobs/leads/news wait 7 days locally, others 2; important/critical items go at once (http links only: chat answers stay in the sealed logs); the current day is never pushed. Deep research and chats are not pushed raw.
- Local data (the scrapers' `history/<site>/<day>.json`) is removed ONLY when every file of that day is verified on GitHub. No sign-in, no approval, no network, a failed or unverifiable push: nothing is removed and the files wait in `~/.cosmic/github-sync/outbox`.
- The token comes from the owner's `gh` sign-in on every call (`getGitHubToken`, with `GITHUB_TOKEN`/`GH_TOKEN` stripped); it is never stored, logged or put in a URL. Paths are checked (no `..`, no leading slash).

**Test:** `npx vitest run tests/unit/github-sync.test.ts tests/ui/github-sync.test.tsx`

**Owner-only for now (B-05):** `related()` judges jobs with the OWNER's job choices; the sync pushes the owner's data. A per-profile split would need each profile's own choices.

**Safety additions (B-14):** every plain file is passed through the shared `SECRET_RULES` (keys, tokens, private keys, `Bearer …`) before it is built, and the report says how many were masked; `GitHubFiles.verify` applies the same path rule as writing; `history-clean.ts` is the only write to the scrapers' database (deletes `history/…` keys only, in one transaction, `busy_timeout` 5 s).
