# Shared kit — store helpers

**Purpose:** hashing and latest-items helpers used by every scraper site.

**Public API:** the parent kit's `index.ts` only; import from `../../shared-website-scraper`.

**Rules:** pure functions; no Electron, no React, no site names; every file <=120 lines, one job per file.

**Test:** `npx vitest run tests/unit/website-scrapers`

## Storage design (today files, tomorrow a database)

- **Today:** JSON files behind `StoreIO` (`read / write / remove / list`): latest items per site, last 50 runs, and `history/<site>/<YYYY-MM-DD>.json` (kept 120 days). Small files, nothing loaded all at once.
- **Reading is paged:** screens never ask for "everything". `engine/archive.ts` `page(PageRequest) -> PageResult` returns one page (search words, group/tag, day, page size 5–200, newest first) plus `total` / `pages`. IPC `websiteScrapers.page`, UI `StoredTable` (card dashboard and each website's Scraped tab).
- **Later (SQLite or other):** implement the same `StoreIO`/`HistoryStore` methods, or answer `page()` with one indexed query (`WHERE site IN … AND day … AND title LIKE …  ORDER BY fetched_at DESC LIMIT … OFFSET …`). Contract, IPC and UI stay as they are. Add a migration that imports the JSON files once.
