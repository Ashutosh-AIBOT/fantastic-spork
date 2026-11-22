import { CUSTOM_SITES } from '../job-engine'
import { jobSites } from '../../shared-leader-readers'

const slugOf = (id: string): string | null => (/^jb-(.+)$/.exec(id)?.[1] && !id.endsWith('-links') ? id.slice(3) : null)

/** True for a website of the Jobs Scrapper user (its id starts with `jb-`). */
export const isJobSite = (id: string): boolean => slugOf(id) !== null

/**
 * The reader of a Jobs Scrapper website: a ready-made reader of `../sites` (RemoteOK, Himalayas, ...), Remotive, or a company board (Greenhouse, Lever, Ashby).
 * Feeds (`ref` is an address) and link-only websites have none here: the generic reader reads the feed, a link is never read.
 */
export function jobLoader(id: string): (() => Promise<unknown>) | undefined {
  const slug = slugOf(id); const site = slug ? jobSites()[slug] : undefined; const ref = site?.ref
  if (!ref || site?.kind === 'link' || /^https?:/.test(ref)) return undefined
  if (/^(greenhouse|lever|ashby):/.test(ref)) return () => import('./boards')
  if (ref === 'remotive') return () => import('./remotive')
  return CUSTOM_SITES[ref]
}
