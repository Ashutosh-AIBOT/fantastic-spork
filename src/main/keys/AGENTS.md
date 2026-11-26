# Keys (main/keys)

**Purpose:** P16 "Keys & access": the person adds a key (API key, token, password) once and grants it to a card; with "include the cards inside it" every card below may use it too.

**Interface (`index.ts`):** `registerKeys(userData)` wires IPC `keys:*`; `appKeys()` returns the `KeyStore` (card-control's `use_key` / `request_key_access` / `list_keys` use it through `CardControlDeps.keys`).

**Rules:**
- Values are encrypted with the OS key store (Electron safeStorage); with none available, saving is refused — never plain text.
- No IPC channel and no agent tool returns a value, except `use_key` with `reveal: true` for an agent the person allowed on that key. Otherwise the app makes the HTTPS request itself (public https only) and masks the key in the reply.
- Every saved value is registered with `registerKnownSecret`, so `maskSecrets` hides it in logs, exports and uploads.
- An agent's first use of a key waits for the person's approval (Permissions); later uses are logged on the card.
- Scope = the P12 rule: a grant covers its card, or with `includeChildren` the cards inside it; never siblings or parents.

**Test:** `npx vitest run tests/unit/card-keys.test.ts tests/ui/card-keys-page.test.tsx`
