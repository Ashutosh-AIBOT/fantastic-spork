/** The users the system creates itself (nobody can add, rename or remove them). Domains-Lord reads the websites of the knowledge domains; World Leaders follows well-known public people. */
export interface SystemUser { id: 'domains-lord' | 'world-leaders' | 'world-companies' | 'jobs-scrapper' | 'leads-scrapper'; name: string; icon: string; about: string; ready: boolean }

export const SYSTEM_USERS: readonly SystemUser[] = [
  { id: 'domains-lord', name: 'Domains-Lord', icon: '🌐', ready: true, about: 'Reads the public websites of the 100 knowledge domains and Trending. One workspace for each group, and for each domain one card for every section of its websites.' },
  { id: 'world-leaders', name: 'World Leaders', icon: '🌍', ready: true, about: 'Follows the world\'s well-known public people: a workspace for each field, a profile for each person, and cards for their life story, business, studies, social media and news.' },
  { id: 'world-companies', name: 'World Companies', icon: '🏢', ready: true, about: 'Follows well-known companies: a workspace for each industry, a profile for each company (from the most grown to the youngest), and cards for its overview, funding and growth, team, products and news.' },
  { id: 'jobs-scrapper', name: 'Jobs Scrapper', icon: '💼', ready: true, about: 'The latest jobs from job boards, company career boards and portals: a workspace for each kind of source, a profile for each website, and cards for its latest jobs and its links.' },
  { id: 'leads-scrapper', name: 'Leads Scrapper', icon: '🎯', ready: true, about: 'Work that people and companies ask for: freelance marketplaces, community requests, bounties and hiring signals. A workspace for each kind, a profile for each website, cards for its latest leads and its links.' }
]

/** One card of the system: a section of the websites of one domain (for example "News and magazines" of Physics). Its Agent and Dashboard are fixed. */
export interface SystemCardInfo { id: string; name: string; domain: number; domainName: string; section: string; sites: number }

/** One workspace of Domains-Lord: a group of domains (or Trending), with its cards. */
export interface SystemWorkspace { id: string; name: string; group: number; cards: SystemCardInfo[] }

export interface SystemTree { user: SystemUser; workspaces: SystemWorkspace[]; cards: number }

export const SYSTEM_CARD_PREFIX = 'sys-'
export const isSystemCardId = (id: unknown): id is string => typeof id === 'string' && id.startsWith(SYSTEM_CARD_PREFIX)

/** "🏛️ Official bodies and primary sources" -> "Official bodies and primary sources"; "3. YouTube and video trends" -> "YouTube and video trends". */
export const cleanSection = (heading: string): string => heading.replace(/^[^\p{L}\p{N}]+/u, '').replace(/^\d+\.\s*/, '').trim()

export const systemCardId = (domain: number, section: string): string =>
  `${SYSTEM_CARD_PREFIX}${String(domain).padStart(3, '0')}-${cleanSection(section).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)}`
