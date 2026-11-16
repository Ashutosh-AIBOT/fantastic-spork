# components/auth

**Purpose:** Google session seed and login helpers used when a card or tab is created.

**Public API:** `seedGoogleSession(profile, partition)`.

**Rules:**
- No site-specific text.
- Side effects only through injected functions.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `main/profiles/google-session-sync.ts`, `login-helpers.ts`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
