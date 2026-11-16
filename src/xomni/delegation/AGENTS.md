# xomni/delegation

**Purpose:** Send A2A requests to child agents, route `@mentions`, wait for the reply, handle cancel and timeout.

**Public API:** `delegate(request)` returns an A2A reply.

**Rules:**
- Import only this folder, `src/components/`, `src/shared/` and other Xomni parts through their `index.ts`.
- Never import a card or a suite.
- Every file <= 120 lines; one job per file.

**Code today (until it moves):** `renderer/.../chat/{a2a-execution-runner,delegate-to-child,parse-delegation,resolve-child-channel,use-a2a-agent-bus}.ts`, `main/dashboard/{agent-channel-resolver,direct-dispatch-helper}.ts`

**Test:** `npx vitest run tests/architecture/collections-shape.test.ts`
