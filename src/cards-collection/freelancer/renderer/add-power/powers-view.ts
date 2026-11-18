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

export const POWER_GROUPS = [
  { key: 'full-control', title: 'Full Website Automatic Controller', hint: 'Slack, WhatsApp, Teams and AgentWork: read, send and control, with logs and permissions.', ready: true },
  { key: 'website-scrapers', title: 'Website Data Scrapers', hint: 'Read public data from job portals and data sites. Each site has its own scraper; open the control page to run one now and see the logs.', ready: true },
  { key: 'automation-flows', title: 'Content Flow Automation', hint: 'Run a flow of steps across your powers.', ready: false },
  { key: 'domain-scrapers', title: 'Domain Website Scrapers', hint: 'Collect data from large domains.', ready: false }
] as const

export type PowerGroupKey = (typeof POWER_GROUPS)[number]['key']
