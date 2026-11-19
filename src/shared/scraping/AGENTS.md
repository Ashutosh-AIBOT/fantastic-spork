# Scraping scope (shared)

**Purpose:** The on/off rules for websites, domains and groups. A choice is stored only where a person made one (`g:03`, `d:031`, `s:<site id>`); a website follows the nearest choice (itself, its domain, its group); nothing chosen = off.

**Interface:** `siteOn`, `toggle` (clears the choices below, stores nothing that changes nothing), `summarize` (on/total per domain and group), `tri`, `buildIndex`. Import from `shared/scraping`.

**Rules:** pure functions, never change their input; no Electron, no DOM; a parent count always equals the sum of its sites.

**Test:** `npx vitest run tests/unit/scraping`.
