import type { PowerState } from '../../../../shared/powers'

/** How each power state is worded and coloured on the Add Power page. */
export const STATE_LABEL: Record<PowerState, string> = {
  'not-added': 'Not added',
  added: 'Added',
  connecting: 'Connecting…',
  connected: 'Connected',
  degraded: 'Degraded',
  error: 'Error'
}

export type StateTone = 'off' | 'ok' | 'wait' | 'warn' | 'bad'

export const STATE_TONE: Record<PowerState, StateTone> = {
  'not-added': 'off', added: 'wait', connecting: 'wait', connected: 'ok', degraded: 'warn', error: 'bad'
}

/** One entry of the sidebar: a suite group, the 100 domains or the fields of world leaders. `ready: false` means nothing is in that folder yet. */
export interface PowerEntry { key: string; title: string; icon: string; hint: string; ready: boolean }

/**
 * The Add Power page has three major sections, the three folders of `src/All-Scrapping`: the suites collection (one entry per suite folder group), the domains scrapper
 * (the 100 domains) and the world leaders (the fields). A power shows only in its own entry.
 */
export const POWER_SECTIONS: ReadonlyArray<{ key: string; title: string; icon: string; entries: readonly PowerEntry[] }> = [
  { key: 'suites-collection', title: 'Suites collection', icon: '🧩', entries: [
    { key: 'full-control', title: 'Full Website Automatic Controller', icon: '🎛️', hint: 'Slack, WhatsApp, Teams and AgentWork: read, send and control, with logs and permissions.', ready: true },
    { key: 'jobportals-scrapper', title: 'Job Portals', icon: '💼', hint: 'Find the newest jobs, match them to your resume and apply, one control page per portal (Naukri first). Each portal is isolated in its own folder.', ready: true },
    { key: 'website-scrapers', title: 'Website Data Scrapers', icon: '🕸️', hint: 'Read public data from job sites and data sites. Each site has its own scraper; open the control page to run one now and see the logs.', ready: true },
    { key: 'leads-scrapper', title: 'Leads Scrapers', icon: '🎯', hint: 'Find and collect leads for a service.', ready: false },
    { key: 'automation-flows', title: 'Content Flow Automation', icon: '🔁', hint: 'Run a flow of steps across your powers.', ready: false }
  ] },
  { key: 'domains-scrapper', title: 'Domains scrapper', icon: '🌐', entries: [
    { key: 'domains', title: 'All 100 domains', icon: '🌐', hint: 'Knowledge domains this card follows. Each one has its own folder in the domains scrapper and its public sources; reading is polite, slow and public only.', ready: true }
  ] },
  { key: 'world-leaders', title: 'World leaders', icon: '🌍', entries: [
    { key: 'world-leaders', title: 'Fields of world leaders', icon: '🌍', hint: 'Public, well-known people grouped by field (AI, science, doctors, founders and more). Switch a field on to follow its people; only public information is used.', ready: true }
  ] }
]

export const POWER_GROUPS: readonly PowerEntry[] = POWER_SECTIONS.flatMap((s) => s.entries)

export type PowerGroupKey = string
