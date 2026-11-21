import { createElement, type ComponentType } from 'react'
import { SiteAgent } from '../../../All-Scrapping/tester-website-scrapers/website-control/renderer'
import { NaukriAgentPanel, NaukriRailStats } from '../../../All-Scrapping/suites-collection/jobportals-scrapper/naukri/renderer'

/**
 * Pieces a suite adds around its website tab, by suite id (the tab id of the suite's site):
 * `agent` is the suite's own agent chat (shown by the Split button: site, site + agent, agent), `rail` is the block of numbers at the top of the right rail.
 */
export const SUITE_AGENT: Record<string, ComponentType<{ projectId: string }>> = { naukri: NaukriAgentPanel }
export const SUITE_RAIL: Record<string, ComponentType> = { naukri: NaukriRailStats }

const siteAgents = new Map<string, ComponentType<{ projectId: string }>>()
/** The agent of one website of a Domain Scrapper card (the tab `site:<id>`): the same component for the same website, so its chat is not reset when the screen redraws. */
export function websiteAgentFor(siteId: string, siteName = ''): ComponentType<{ projectId: string }> {
  let c = siteAgents.get(siteId)
  if (!c) { c = ({ projectId }) => createElement(SiteAgent, { projectId, siteId, siteName }); siteAgents.set(siteId, c) }
  return c
}
