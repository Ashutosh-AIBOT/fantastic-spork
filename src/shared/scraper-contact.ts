/** The one config value that identifies the scraper. A real contact URL is mandatory:
 * without it the fetcher must refuse to start instead of sending an anonymous UA. */
export const CONTACT_ENV = 'COSMIC_SCRAPER_CONTACT_URL'

export function scraperContact(value: string = process.env[CONTACT_ENV] ?? ''): string {
  try {
    const u = new URL(value)
    const host = u.hostname.toLowerCase()
    if (!['http:', 'https:'].includes(u.protocol)) throw new Error('bad protocol')
    if (host === 'localhost' || host.endsWith('.local') || host === 'example.com' || !host.includes('.')) {
      throw new Error('not a real contact host')
    }
    return value
  } catch {
    throw new Error(`${CONTACT_ENV} must be a real contact URL before scraping (for example https://your.site/contact)`)
  }
}

export function scraperUserAgent(contact: string): string {
  return `CosmicBrowserScraper/1.0 (+${scraperContact(contact)})`
}
