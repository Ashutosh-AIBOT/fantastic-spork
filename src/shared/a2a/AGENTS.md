# A2A contract (shared)

**Purpose:** The one message format between the card agent (Xomni) and suite child agents. Xomni never acts on a site itself; it sends a request, the child agent acts, the reply comes back.

**Interface:** `createRequest`, `validateRequest`, `makeReply`, `formatAddress`, `parseAddress`, `parseMention`, types. Import from `shared/a2a`.

**Rules:** a request never crosses cards; every request has a `corr` that also appears in its reply and logs; deadline <= 120 s; statuses are `ok|denied|error|cancelled|timeout`; no Electron, no network.

**Test:** `npx vitest run tests/unit/collections`.
