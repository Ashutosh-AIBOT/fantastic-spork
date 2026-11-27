# Local AI (main/local-ai)

**Purpose:** plan v4 §T. This is the small AI model on this laptop, for Local mode and as the fallback in Hybrid mode. It is downloaded only when you ask, started only when used, stopped after 5 minutes idle, and kept inside the laptop's limits (≈1.6 GB of free RAM, CPU only).

**Interface (`index.ts`):**
- `createLocalAi(userData, pool)` returns `{ installer, runtime }` and gives the runtime to the AI pool as its `LocalModel`.
- `registerLocalAiIpc(…)` wires `local-ai:*`.

**Rules:**
- Every download is pinned (URL + SHA-256 in `catalog.ts`): the llama.cpp b12292 CPU build, and the Qwen2.5 0.5B / 1.5B Q4_K_M GGUF files (Apache-2.0). A mismatch deletes the file. Nothing is run before its hash matched.
- Files go to `<work folder>/40-models`. Remove deletes them.
- The process (`nice -n 10 llama-server`) runs on 127.0.0.1 with a random port and a random API key, 4 threads, 4k context, one slot. At most one process.
- **It refuses to start** when free RAM is below the model's needs plus 400 MB, or when on battery (unless allowed).
- **It stops:** after 5 minutes idle, when free RAM drops below 500 MB while idle, and on app quit.
- No embeddings: Local mode uses keyword search.
- Conversations are fitted to the 4k context (`fitContext`).

**Test:** `npx vitest run tests/unit/local-ai.test.ts`
