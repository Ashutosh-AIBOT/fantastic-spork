import { MORE_API, MORE_PARSE } from './ats-more'
import { cleanJobText, extractJobContext } from './job-extract'
import { contentHash, type PoliteHttp, type ScrapeItem } from '../../tester-website-scrapers/shared-website-scraper'

/** A job as every reader gives it: a title and apply link, who and where, when it was posted, pay when stated. Nothing is invented. */
export interface JobRow { id: string; title: string; url: string; company: string; location: string; remote: boolean; postedAt: string | null; pay: string | null; team: string; desc?: string }
export type BoardKind = 'greenhouse' | 'lever' | 'ashby' | 'workable' | 'recruitee' | 'smartrecruiters'
const iso = (v: unknown): string | null => { const t = typeof v === 'number' ? v : Date.parse(String(v ?? '')); return Number.isFinite(t) && t > 0 ? new Date(t).toISOString() : null }
const NAME = (slug: string): string => slug.replace(/(^|-)([a-z])/g, (_m, a: string, b: string) => `${a ? ' ' : ''}${b.toUpperCase()}`)

export function parseGreenhouse(body: string, company: string): JobRow[] {
  const jobs = (JSON.parse(body) as { jobs?: Array<{ id: number; title: string; absolute_url: string; location?: { name?: string }; updated_at?: string; first_published?: string; company_name?: string }> }).jobs ?? []
  return jobs.map((j) => ({ id: String(j.id), title: j.title, url: j.absolute_url, company: j.company_name || NAME(company), location: j.location?.name ?? '', remote: /remote/i.test(j.location?.name ?? ''), postedAt: iso(j.first_published ?? j.updated_at), pay: null, team: '' }))
}
export function parseLever(body: string, company: string): JobRow[] {
  const jobs = JSON.parse(body) as Array<{ id: string; text: string; hostedUrl: string; createdAt?: number; descriptionPlain?: string; categories?: { location?: string; team?: string; commitment?: string }; workplaceType?: string }>
  return jobs.map((j) => ({ id: j.id, title: j.text, url: j.hostedUrl, company: NAME(company), location: j.categories?.location ?? '', remote: j.workplaceType === 'remote' || /remote/i.test(j.categories?.location ?? ''), postedAt: iso(j.createdAt), pay: null, team: j.categories?.team ?? '', desc: cleanJobText(j.descriptionPlain) }))
}
export function parseAshby(body: string, company: string): JobRow[] {
  const jobs = (JSON.parse(body) as { jobs?: Array<{ id: string; title: string; jobUrl: string; location?: string; isRemote?: boolean; workplaceType?: string; publishedAt?: string; department?: string; descriptionPlain?: string; compensation?: { compensationTierSummary?: string } }> }).jobs ?? []
  return jobs.map((j) => ({ id: j.id, title: j.title, url: j.jobUrl, company: NAME(company), location: j.location ?? '', remote: Boolean(j.isRemote) || j.workplaceType === 'Remote', postedAt: iso(j.publishedAt), pay: j.compensation?.compensationTierSummary ?? null, team: j.department ?? '', desc: cleanJobText(j.descriptionPlain) }))
}
const API: Record<BoardKind, (co: string) => string> = { greenhouse: (c) => `https://boards-api.greenhouse.io/v1/boards/${c}/jobs`, lever: (c) => `https://api.lever.co/v0/postings/${c}?mode=json&limit=100`, ashby: (c) => `https://api.ashbyhq.com/posting-api/job-board/${c}` , ...MORE_API }
const PARSE: Record<BoardKind, (b: string, c: string) => JobRow[]> = { greenhouse: parseGreenhouse, lever: parseLever, ashby: parseAshby, ...MORE_PARSE }

export const toItem = (r: JobRow, siteId: string, sourceId: string, stamp: string): ScrapeItem & { company: string; location: string; remote: boolean; salaryText: string | null; postedAt: string | null; applyUrl: string; experience?: string; skills?: string[] } => {
  const ctx = extractJobContext(`${r.title} ${r.desc ?? ''}`)
  const meta = [r.team, r.location, r.pay].filter(Boolean).join(' · ')
  const snippet = (r.desc ? `${meta ? `${meta} — ` : ''}${r.desc}` : meta).slice(0, 500)
  return {
    title: r.title, url: r.url, publishedAt: r.postedAt, snippet, sourceId, siteId, hash: contentHash([siteId, r.id]), fetchedAt: stamp,
    company: r.company, location: r.location, remote: r.remote, salaryText: r.pay, postedAt: r.postedAt, applyUrl: r.url,
    ...(r.remote ? { tag: 'Remote' } : {}), ...ctx
  }
}

/** One company's open roles, the newest 100 first. `ref` is `<board>:<company>` (for example `greenhouse:stripe`). */
export async function readBoard(http: PoliteHttp, ref: string, siteId: string, sourceId: string, now: () => number): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const [kind, company] = ref.split(':') as [BoardKind, string]; if (!API[kind] || !company) return []
  const res = await http.get(API[kind](company), { timeoutMs: 25_000, maxBytes: 25_000_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `${kind} answered ${res.status}.` }
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  return PARSE[kind](res.body, company).sort((a, b) => (b.postedAt ?? '').localeCompare(a.postedAt ?? '')).slice(0, 100).map((r) => toItem(r, siteId, sourceId, stamp))
}
