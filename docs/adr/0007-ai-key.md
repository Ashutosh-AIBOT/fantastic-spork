# ADR 0007 — AI key: NVIDIA NIM only, read from env behind an interface

## Context

Requirements: "Keys and paid services: NVIDIA NIM API key only, stored in .env; globally for the application; no Slack OAuth credentials needed." The AI agent (Xomni) reads recent messages and generates answers; it calls an LLM provider.

## Options considered

| Option | Fit | Why not chosen |
|---|---|---|
| NVIDIA NIM API key from `.env`, global (chosen) | Exact match to requirements | None |
| Per-user or per-card AI keys | Overkill for v1 | Requirement says "globally for the application" |
| Multiple LLM providers | Scope creep | One approved paid service only; adding providers needs client approval |
| Fake / hard-coded AI answers | Violates real-vs-demo | Real data flows through the real backend; a fake may exist only under `tests/` |

## Decision

- A single NVIDIA NIM API key is read from `NVIDIA_NIM_API_KEY` in `.env` / environment at runtime, globally for the application.
- The AI client lives behind an interface so a missing key produces a clear "not configured yet" state in the product, never fake success; tests may use a fake only under `tests/` and selected only by tests.
- No key value is committed, logged or printed; code references `$SECRET_<NAME>` placeholders.

## Consequences

- If the key is missing, setup still works (optional AI key in the wizard) and the AI agent shows "not configured yet" instead of answering.
- All AI calls have timeouts; retries with backoff only for idempotent calls; the call runs in the background with a visible status.
