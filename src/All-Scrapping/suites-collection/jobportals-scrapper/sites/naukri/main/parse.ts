import { makeJob, pick, pickAll, plainText, splitBlocks, type JobItem } from '../../../../../tester-website-scrapers/shared-website-scraper'

const CARD = /<div class="srp-jobtuple-wrapper"/

/** How fresh Naukri says a job is. "Just now" is its newest bucket (the last hour or so); it gives no exact minutes. */
export type Freshness = 'now' | 'hours' | 'today' | 'days' | 'unknown'
export function freshnessOf(text: string | undefined): Freshness {
  const t = (text ?? '').trim().toLowerCase()
  if (t === 'just now') return 'now'
  if (/hour/.test(t)) return 'hours'
  if (t === 'today') return 'today'
  return /day|week|month/.test(t) ? 'days' : 'unknown'
}

/** Naukri's search page, as rendered by a real browser, into jobs. Pure: no network, no browser. */
export function parseSearch(html: string, siteId: string, sourceId: string, now: () => number): JobItem[] {
  return splitBlocks(html, CARD).map((b): JobItem | null => {
    const url = pick(b, /<a class="title[^"]*"[^>]*href="([^"]+)"/)
    const title = plainText(pick(b, /<a class="title[^"]*"[^>]*>([\s\S]*?)<\/a>/))
    if (!url || !title) return null
    const postedText = plainText(pick(b, /class="job-post-day[^"]*">([\s\S]*?)<\/span>/))
    return makeJob({
      title, url, company: plainText(pick(b, /class="[^"]*comp-name[^"]*"[^>]*>([\s\S]*?)<\/a>/)),
      location: plainText(pick(b, /class="locWdth">([\s\S]*?)<\/span>/)), remote: /work from home|remote/i.test(b),
      experience: plainText(pick(b, /class="expwdth">([\s\S]*?)<\/span>/)) || undefined,
      salaryText: plainText(pick(b, /class="sal[^"]*"[^>]*>(?:<[^>]+>)*([^<]+)/)) || null,
      skills: pickAll(b, /<li class="[^"]*tag-li[^"]*">([\s\S]*?)<\/li>/).map(plainText).slice(0, 12),
      portalJobId: pick(b, /data-job-id="(\d+)"/) || undefined, postedText: postedText || undefined,
      postedAt: freshnessOf(postedText) === 'now' ? new Date(now()).toISOString() : null,
      snippet: plainText(pick(b, /class="job-desc[^"]*">([\s\S]*?)<\/span>/))
    }, { siteId, sourceId, now })
  }).filter((j): j is JobItem => j !== null)
}

/** The jobs that are the newest bucket, matching any of the wanted words in title or skills (empty list = all). */
export function newestMatching(jobs: readonly JobItem[], words: readonly string[]): JobItem[] {
  const w = words.map((x) => x.toLowerCase())
  return jobs.filter((j) => freshnessOf(j.postedText) === 'now' && (w.length === 0 || w.some((x) => `${j.title} ${(j.skills ?? []).join(' ')}`.toLowerCase().includes(x))))
}
