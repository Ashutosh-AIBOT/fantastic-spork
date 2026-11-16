# Trace (shared)

**Purpose:** The strict trace. Every call into a suite, A2A hop, send, scrape or schedule ends in exactly one event with company, profile, card, tab, suite, controller, outcome, reason, duration and a correlation id. The last 15 minutes are kept per card and globally.

**Interface:** `withTrace(options, fn, deps)`, `TraceBuffer` (`add`, `read`, `prune`, `clearCard`), `redact`, `TraceDenied`, `TraceTimeout`, types. Import from `shared/trace`.

**Rules:** exactly one terminal event per call (ok, denied, error, cancelled, timeout); logging never breaks the call; keys, tokens, cookies are removed and message bodies cut to 80 characters before storing; events of one company are never readable from another; events older than 15 minutes are dropped; no Electron, no DOM.

**Test:** `npx vitest run tests/unit/trace`.
