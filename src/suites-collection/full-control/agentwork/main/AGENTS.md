# AgentWork portal (main process)

**Purpose:** Talks to the AgentWork portal on behalf of a dashboard card. The client is given the card session's `fetch`, so cookies never cross cards. Every call returns a result union: success, or a classified failure (`invalid_input`, `unreachable`, `signed_out`, `timeout`, `bad_response`, `http_error`). It never returns a success the portal did not report.

**Interface:** `createPortalClient({ fetch })`, `resolveBaseUrl`. Import from the suite door `suites-collection/full-control/agentwork`.

**Rules:** no fabricated or fallback results; base URL must be https (http only for localhost); session ids validated before they reach a URL; files <= 300 lines; no Electron import in `portal-client.ts`/`portal-http.ts` (they are tested with a fake fetch).

**Test:** `npx vitest run tests/unit/agentwork`.
