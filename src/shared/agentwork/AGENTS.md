# AgentWork audit prompts

**Purpose:** The five audit prompts (security, quality, QA, two-axis review, release gate) as pure data, plus helpers that make user text safe to embed (fenced as data, control characters removed, length capped).

**Interface:** `AUDIT_SUITES`, `findAuditSuite(id)`, `safeProjectName`, `fenceContext`. Import from `shared/agentwork`.

**Rules:** pure functions only; no Electron or React; files <= 300 lines. Prompts must never tell the portal to assume a pass.

**Test:** `npx vitest run tests/unit/agentwork`.
