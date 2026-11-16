# Collections contracts (shared)

**Purpose:** Types and validators for `card.json`, `suite.json` and `src/registry.json`. The shell reads only these manifests.

**Interface:** `validateCardDescriptor`, `validateSuiteDescriptor`, `validateRegistry`, `cardAllowsSuite`, `FULL_CONTROL_REQUIRED`, types. Import from `shared/collections`.

**Rules:** pure data and pure functions; errors are plain sentences; a full-control suite must provide every item in `FULL_CONTROL_REQUIRED`; files <= 120 lines.

**Test:** `npx vitest run tests/unit/collections`.
