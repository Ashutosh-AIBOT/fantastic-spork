# Slack control page (renderer/control-page)

**Purpose:** Per-source control page of the Slack suite: which channels the dashboard scrapes and the agent reads, writes or auto-replies to; schedule and engine; scrape logs.

**Public API:** `index.ts`: `SlackControlPage`, `SlackControlPageProps`. Core passes `host` (`ControlHost` from `src/components/kit`): the store hook, the scrape log list and the schedule section.

**Rules:**
- State, handlers and save calls live in `use-*.ts` hooks, composed once in `useControlModal.ts`; screens only draw.
- Import only this suite, `src/components/` (through its index) and `src/shared/`; the core pieces arrive through `host`.
- No behaviour, text, aria-label, test id or style change in a move or split; design polish is a separate pass.
- Every file <= 120 lines; one job per file.

**Test:** `npx vitest run tests/ui/control-page/slack-control-page-features.test.tsx`
