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

/**
 * The sections of the Add Power page, one per suite folder group, in the order people use them. A section lists only the powers of its own group;
 * `ready: false` means no suite is in that folder yet, and the page says so honestly.
 */
export const POWER_GROUPS = [
  { key: 'full-control', title: 'Full Website Automatic Controller', icon: '🎛️', hint: 'Slack, WhatsApp, Teams and AgentWork: read, send and control, with logs and permissions.', ready: true },
  { key: 'jobportals-scrapper', title: 'Job Portals', icon: '💼', hint: 'Find the newest jobs, match them to your resume and apply, one control page per portal (Naukri first). Each portal is isolated in its own folder.', ready: true },
  { key: 'website-scrapers', title: 'Website Data Scrapers', icon: '🕸️', hint: 'Read public data from job sites and data sites. Each site has its own scraper; open the control page to run one now and see the logs.', ready: true },
  { key: 'domains-scrapper', title: 'Domain Website Scrapers', icon: '🌐', hint: 'Collect data from large domains.', ready: false },
  { key: 'leads-scrapper', title: 'Leads Scrapers', icon: '🎯', hint: 'Find and collect leads for a service.', ready: false },
  { key: 'automation-flows', title: 'Content Flow Automation', icon: '🔁', hint: 'Run a flow of steps across your powers.', ready: false }
] as const

export type PowerGroupKey = (typeof POWER_GROUPS)[number]['key']
