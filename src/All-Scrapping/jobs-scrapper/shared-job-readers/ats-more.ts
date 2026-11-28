import type { JobRow } from './ats'
import { cleanJobText } from './job-extract'

/** Workable, Recruitee and SmartRecruiters company boards: their public job lists, read into the same JobRow as Greenhouse, Lever and Ashby. */
const iso = (v: unknown): string | null => { const t = Date.parse(String(v ?? '')); return Number.isFinite(t) && t > 0 ? new Date(t).toISOString() : null }
const NAME = (slug: string): string => slug.replace(/(^|-)([a-z0-9])/g, (_m, a: string, b: string) => `${a ? ' ' : ''}${b.toUpperCase()}`)
const place = (...p: Array<string | undefined | null>): string => p.filter(Boolean).join(', ')

export function parseWorkable(body: string, company: string): JobRow[] {
  const d = JSON.parse(body) as { name?: string; jobs?: Array<{ title: string; shortcode: string; url?: string; shortlink?: string; telecommuting?: boolean; department?: string; city?: string; state?: string; country?: string; published_on?: string; created_at?: string; description?: string; requirements?: string }> }
  return (d.jobs ?? []).map((j) => ({ id: j.shortcode, title: j.title, url: j.url ?? j.shortlink ?? `https://apply.workable.com/${company}/j/${j.shortcode}/`, company: d.name || NAME(company), location: place(j.city, j.state, j.country), remote: Boolean(j.telecommuting), postedAt: iso(j.published_on ?? j.created_at), pay: null, team: j.department ?? '', desc: cleanJobText([j.description, j.requirements].filter(Boolean).join(' ')) }))
}
export function parseRecruitee(body: string, company: string): JobRow[] {
  const d = JSON.parse(body) as { offers?: Array<{ id: number; title: string; careers_url?: string; location?: string; city?: string; country?: string; remote?: boolean; company_name?: string; department?: string; published_at?: string; created_at?: string; description?: string }> }
  return (d.offers ?? []).map((j) => ({ id: String(j.id), title: j.title, url: j.careers_url ?? `https://${company}.recruitee.com/o/${j.id}`, company: j.company_name || NAME(company), location: j.location || place(j.city, j.country), remote: Boolean(j.remote) || /remote/i.test(j.location ?? ''), postedAt: iso(j.published_at ?? j.created_at), pay: null, team: j.department ?? '', desc: cleanJobText(j.description ?? '') }))
}
export function parseSmartRecruiters(body: string, company: string): JobRow[] {
  const d = JSON.parse(body) as { content?: Array<{ id: string; name: string; releasedDate?: string; company?: { name?: string }; department?: { label?: string }; location?: { fullLocation?: string; city?: string; country?: string; remote?: boolean } }> }
  return (d.content ?? []).map((j) => ({ id: j.id, title: j.name, url: `https://jobs.smartrecruiters.com/${company}/${j.id}`, company: j.company?.name || NAME(company), location: j.location?.fullLocation || place(j.location?.city, j.location?.country), remote: Boolean(j.location?.remote), postedAt: iso(j.releasedDate), pay: null, team: j.department?.label ?? '' }))
}
export const MORE_API = {
  workable: (c: string): string => `https://apply.workable.com/api/v1/widget/accounts/${c}`,
  recruitee: (c: string): string => `https://${c}.recruitee.com/api/offers/`,
  smartrecruiters: (c: string): string => `https://api.smartrecruiters.com/v1/companies/${c}/postings?limit=100`
}
export const MORE_PARSE = { workable: parseWorkable, recruitee: parseRecruitee, smartrecruiters: parseSmartRecruiters }
