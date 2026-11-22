import { parseLeaderSite } from './leader-facts'

export type { LeadersFile, LeaderPerson, LeaderField } from './leader-data'
export { boardSites, loadBoard, jobSites, leadSites, loadCompanies, loadJobs, loadLeaders, loadLeads } from './leader-data'
export type { BoardSiteRec } from './leader-data'
export { parseLeaderSite } from './leader-facts'

/** A website of a leader's personal cards that has a reader of its own (the researched facts, the page views); the others are feeds read by the generic reader. */
export const isLeaderSite = (id: string): boolean => parseLeaderSite(id) !== null
export const leaderLoader = (id: string): (() => Promise<unknown>) | undefined => { const s = parseLeaderSite(id); return !s ? undefined : s.kind === 'views' ? () => import('./leader-views') : s.kind === 'hn' ? () => import('./leader-hn') : () => import('./leader-facts') }
