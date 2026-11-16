# Isolation (shared)

**Purpose:** The single place a browser-session partition name is built. Every name contains the company id, so two companies, cards or tabs can never share a session.

**Interface:** `partitionFor(scope)`, `parsePartition(name)`, `isLegacyPartition(name)`, `assertSafeId`, `PartitionScope`. Import from `shared/isolation`.

**Rules:** ids are 1-64 letters, digits, `_` or `-` (no dots, so names parse back exactly); never write a `persist:` string by hand; legacy names stay readable until the migration ticket A03 maps them; no Electron, no DOM.

**Test:** `npx vitest run tests/unit/isolation`.
