# AI pool (main/ai-pool)

**Purpose:** plan v4 §S. This module is Settings → AI → NVIDIA keys. It covers the main key from the AI settings plus any number of extra NVIDIA keys, and every AI feature shares them. When a key is rate-limited (429), out of credit (402), rejected (401/403) or failing (5xx/network), the call moves to the next ready key automatically. It also stores the AI mode (Cloud / Hybrid / Local).

**Interface (`index.ts`):**
- `createAiPool(userData, globalKey)` returns the `AiPoolService`. It is passed to `AiSettingsService` as `pool`, so `getProvider()` returns a `PooledNimProvider`, which has the same API as `NimProvider`.
- `registerAiPoolIpc(service)` wires the `ai-pool:*` channels.
- `appAiPool()` returns the service once it has been created.

**Rules:**
- **Where keys live:** extra keys are stored in the P16 `KeyStore` as service `nvidia-nim` (safeStorage, masked in logs). The main key stays in the AI settings store (no migration). No IPC channel returns a key value.
- **Per-key settings:** each key has a token bucket (`rpm`, default 40) and a concurrency cap (default 4).
- **Key states:**

  | State | Cause | Ends |
  |---|---|---|
  | `cooling` | 429 | after Retry-After, or backoff from 2 s to 60 s |
  | `error` | 5xx or network failure | after backoff from 5 s to 30 s |
  | `drained` | 402 | at the next UTC day |
  | `invalid` | 401/403 | when a Test succeeds |

- **Choosing a key:** the ready key with the most budget left.
- **Priority:** interactive calls go before background work. Background work keeps `1 − backgroundShare` (default 30%) of each bucket free.
- **Retries:** one retry on another key, then the fallback model. A stream is never retried after it has sent text.
- **Card keys:** a card's or tab's own key (P16 card key) is not pooled; it stays that card's.

**Test:** `npx vitest run tests/unit/ai-pool.test.ts tests/unit/ai-pool-service.test.ts`
