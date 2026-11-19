import type { ScrapingLink, ScrapingSite, ScrapingView } from '../../../../shared/contracts/collections'

type Res<T> = { ok: true; value: T } | { ok: false; error: string }

/** Where the on/off of websites is read and saved: one card (Add Power), or the whole app (Domain scrapers page). The same screens work on both. */
export interface ScopeApi {
  view: () => Promise<Res<ScrapingView>>
  sites: (domain: number) => Promise<Res<ScrapingSite[]>>
  toggle: (key: string, on: boolean) => Promise<Res<ScrapingView>>
  /** Every link of one website from the sources. */
  links: (siteId: string) => Promise<Res<ScrapingLink[]>>
}

export const cardScope = (projectId: string): ScopeApi => ({
  view: () => window.api.collections.scrapingView(projectId),
  sites: (domain) => window.api.collections.scrapingSites({ projectId, domain }),
  toggle: (key, on) => window.api.collections.scrapingToggle({ projectId, key, on }),
  links: (siteId) => window.api.collections.scrapingLinks(siteId)
})

export const globalScope = (): ScopeApi => ({
  view: () => window.api.websiteScrapers.scopeView(),
  sites: (domain) => window.api.websiteScrapers.scopeSites(domain),
  toggle: (key, on) => window.api.websiteScrapers.scopeToggle(key, on),
  links: (siteId) => window.api.collections.scrapingLinks(siteId)
})
