import type { ComponentType } from 'react'
import { NaukriAgentPanel, NaukriRailStats } from '../../../All-Scrapping/suites-collection/jobportals-scrapper/naukri/renderer'

/**
 * Pieces a suite adds around its website tab, by suite id (the tab id of the suite's site):
 * `agent` is the suite's own agent chat (shown by the Split button: site, site + agent, agent), `rail` is the block of numbers at the top of the right rail.
 */
export const SUITE_AGENT: Record<string, ComponentType<{ projectId: string }>> = { naukri: NaukriAgentPanel }
export const SUITE_RAIL: Record<string, ComponentType> = { naukri: NaukriRailStats }
