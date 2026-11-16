# components/logging

**Purpose:** withTrace() and redaction. Every call ends in exactly one trace event.

**Public API:** `withTrace(fn, ctx)`, `redact(obj)`.

**Rules:**
- No site-specific text.
- Side effects only through injected functions.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `main/logging.ts`, `shared/contracts/logs`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
