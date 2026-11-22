import { leadSites } from '../../shared-leader-readers'

const slugOf = (id: string): string | null => (id.startsWith('ld-') && !id.endsWith('-links') ? id.slice(3) : null)
/** True for a website of the Leads Scrapper user (its id starts with `ld-`). */
export const isLeadSite = (id: string): boolean => slugOf(id) !== null

/** The reader of a Leads Scrapper website by its `ref` in `resources/world-leads.json`. Feeds (the ref is an address) are read by the generic reader; link-only websites are never read. */
export function leadLoader(id: string): (() => Promise<unknown>) | undefined {
  const slug = slugOf(id); const site = slug ? leadSites()[slug] : undefined; const ref = site?.ref
  if (!ref || site?.kind === 'link' || /^https?:/.test(ref)) return undefined
  return () => import('./boards')
}
