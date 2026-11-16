# Freelancer Project Card: spec (branch `Freelancer-Project-card`)

All future project-card level work for the freelancer cards lives on this branch. Flow used: ask-matt
(grill -> spec -> tickets -> implement test-first -> code-review). Merge to main only after the gate is green.

## Problem (from the owner)
1. Card layout "Option 2 (Extended)" should include AgentWork; Option 2 becomes the default for now.
2. AgentWork, Slack, Teams, WhatsApp should be independent "suites": each in its own folder with a manifest and docs,
   so anyone can add a suite for any website. Typing/opening a URL that matches a suite should switch on that suite's
   controls (agent control, split, control panel) automatically.
3. Pages and buttons must look professional (size, colour). The right-rail bottom buttons (logs, observability) open
   pages that are not good.
4. The native web page sometimes paints OVER the app's modals ("hides behind the render"). Anything the user clicks
   must appear on top.
5. Two different project settings (navbar item vs. bottom-right button) must become ONE project-level settings page,
   nothing dropped.
6. Security, observability and project-level activity improvements.
7. Schedules must work end to end, manually and when the agent is told to schedule.

## Findings from the code (evidence)
- Layout presets: `src/shared/base-app-presets.ts` (none/standard/extended/full), setting `baseAppLayout`, default `'standard'`
  in `shared/contracts/app/app-settings.ts` and `main/app-settings.ts`; label text in `UnifiedSettingsModal.tsx`.
- Platform backends exist (`main/platforms/*`: discover + scrape). There is NO site-level manifest, no URL->suite match.
- Embed visibility (`profiles.setEmbedVisible`) is toggled ad hoc from ~40 call sites; no single owner => stacking bugs.
- Two project settings pages: rail gear opens `ProjectSettingsHubModal` (3 sections: schedules+polling, monitored
  channels, visibility+rules); navbar item opens `ProjectSettingsTab` (9 sections). Overlapping content, different code.
- Scheduler bug: `scheduler.ts` rewrites a stored interval of 15 to 20 s (direct API) or 30 s (teams/whatsapp), so an
  explicit "every 15 min" is ignored while the agent replies that it is set.
- Agent `set_schedule` only changes the first Slack source and only the scrape interval. It cannot schedule a future
  message or task.

## Decisions
D1 AgentWork is a preset link in Option 2 and Option 3; default layout = Option 2 (`extended`) until the owner changes it.
D2 A "suite" = manifest (pure data, in `src/shared/suites`) + optional main adapter + optional renderer control. The
   manifest is the only thing the core needs; core never imports suite internals.
D3 One central owner of native-embed visibility; modals declare themselves, they do not call setEmbedVisible.
D4 One project settings page; both buttons open it; sections are the union of today's two pages.
D5 An explicitly chosen schedule interval is honoured; the legacy "15 means default" rule applies only to old data.
D6 No feature is deleted; moves are behaviour-preserving with tests.

## Non-goals (this spec)
Scheduled future messages/tasks (needs its own spec: see ticket F12), new platforms beyond the AgentWork suite.

## Gate for every ticket
typecheck, `tests/architecture`, targeted tests, full `vitest run --maxWorkers=3`, boundary script. Own commit.
