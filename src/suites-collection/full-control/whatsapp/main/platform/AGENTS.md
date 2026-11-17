# WhatsApp suite (backend)

**Purpose:** Backend adapter for WhatsApp: discovers channels/chats and reads new messages for a card's source, in browser or direct-API mode. Registered in the platform registry; described for the app by its manifest in `src/shared/suites/builtin/whatsapp.ts` (addresses, capabilities, commands).

**Interface:** `WhatsAppPlatformSuite` (implements `IPlatformBackendAdapter`: `discoverChannels`, `scrapeChannels`, and `login` from `../login`). Import from the suite door `suites-collection/full-control/whatsapp`.

**Minimum a platform suite provides:** its manifest, a backend adapter, and tests. Everything else (control page, chat commands) is optional. See `docs/SUITES.md`.

**Rules:** a failed read or send reports the real reason; sends require `agentWrite` on the channel; one web session per profile or card, never shared across profiles; files <= 300 lines.

**Test:** `npx vitest run tests/unit` (platform and chat-service tests) and `tests/unit/suites`.
