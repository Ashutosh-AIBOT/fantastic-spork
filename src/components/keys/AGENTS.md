# components/keys

**Purpose:** Agent key resolution: tab key, then card key, then global key.

**Public API:** `resolveKey(scope)` returns source and mask, never the raw key.

**Rules:**
- No site-specific text.
- Side effects only through injected functions.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `main/dashboard/ai-settings.ts`, `AiSettingsForm.tsx`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
