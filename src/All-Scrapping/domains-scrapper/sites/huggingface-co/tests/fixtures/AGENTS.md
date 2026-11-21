# huggingface-co/tests/fixtures

**Purpose:** Hugging Face trending models, trending Spaces and daily papers, from its public API: rank with likes or upvotes.

**Rules:** read-only; only the public API; no network in tests (a real saved answer is the fixture); files <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/huggingface-co.test.ts`
