# Site suites (shared)

**Purpose:** One small manifest describes everything the core needs to know about a website suite (Slack, Teams, WhatsApp, AgentWork, or any new site): id, name, icon, the addresses it owns, and optional capabilities and chat commands. A registry validates manifests and answers "which suite owns this address?".

**Interface:** `suiteRegistry` (built-ins loaded), display helpers `suiteName`, `suiteShortName`, `suiteIcon`, `suiteAccent` (by suite id or platform id; unknown id gives a neutral default), `createSuiteRegistry(manifests)`, `validateManifest`, `matchSuite`, `BUILTIN_SUITES`, types. Import from `shared/suites`.

**Minimum a suite needs:** `id`, `name`, `icon`, at least one `urlPatterns` entry. Everything else is optional.

**Add a suite:** copy `examples/example-suite.ts` to `builtin/<id>.ts`, edit it, add it to `builtin/index.ts`, run `npx vitest run tests/unit/suites`. Full guide: `docs/SUITES.md`.

**Rules:** manifests are pure data (no Electron, no React, no network); wildcards need a full domain (`*.example.com`); two suites cannot claim the same address; files <= 300 lines.

**Test:** `npx vitest run tests/unit/suites`.
