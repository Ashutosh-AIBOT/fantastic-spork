# naukri

**Purpose:** Naukri (India's biggest job portal). The search page is built by script, so jobs are read from the page the app's own browser renders, in the person's own signed-in tab. Only Naukri-specific code lives here; common code is in `shared-website-scraper`.

**Rules:** import only the kit door; read-only here; never bypass a challenge or captcha; slow and capped (Naukri's terms forbid automation); applying is separate and always needs the person's approval.

**Test:** `npx vitest run tests/unit/website-scrapers/sites/naukri.test.ts`
