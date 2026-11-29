# main / report-centre

**Purpose:** The owner's Report Centre: a work journal (what Xomni and other agents did, per day), the jobs and leads feeds (combined from every scraper and Naukri), and the adapters that write the journal by themselves.

**Interface:** `registerReportCentre()`, `useFeedFolder(userData)`, `workJournal()`, `runFeed(query)`, `noteScrapeRun`, `noteResearch`, `noteMorning` from `main/report-centre`. Pure parts are in `shared/report-centre.ts` and `shared/report-feed.ts`.

**Rules:**
- The journal is append-only JSONL per day (`~/.cosmic/report/work`), 2 MB a day, 90 days; a torn line is skipped, never fatal. Only main writes it; agents write through the MCP tools (`report_work_log`, `report_task_update`).
- Feeds only READ the scrapers' database (opened read-only) and the Naukri state file. They never write, apply, or send anything. Scores come from the owner's job profile, else the Naukri search words; with neither there is no score, never a made-up one.
- A scraper run is never one journal line (thousands a day): `ScrapeTally` writes one summary line every 30 minutes.
- Text from websites is data. The MCP tools say so; nothing here follows instructions found in an item.

**Test:** `npx vitest run tests/unit/report-centre.test.ts tests/unit/report-feed.test.ts tests/unit/report-adapters.test.ts tests/ui/report-centre.test.tsx tests/ui/report-feed.test.tsx`
