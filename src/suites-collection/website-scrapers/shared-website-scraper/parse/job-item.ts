import { contentHash } from '../store/hash'
import type { JobItem } from '../types'

export interface JobFields {
  title: string; url: string; company?: string; location?: string; remote?: boolean
  postedAt?: string | null; salaryText?: string | null; snippet?: string
  experience?: string; skills?: string[]; employmentType?: string; portalJobId?: string; postedText?: string
}
export interface JobCtx { siteId: string; sourceId: string; now: () => number }

/** Remove tags and decode the common entities; collapse whitespace. */
export function plainText(html: unknown): string {
  return String(html ?? '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

/** One place that turns a site's own fields into the shared JobItem. Missing values stay ''/null — nothing is invented. */
export function makeJob(f: JobFields, ctx: JobCtx): JobItem {
  const postedAt = f.postedAt ?? null
  return {
    title: f.title, url: f.url, publishedAt: postedAt, snippet: (f.snippet ?? '').slice(0, 200),
    sourceId: ctx.sourceId, siteId: ctx.siteId, hash: contentHash([ctx.siteId, f.url]), fetchedAt: new Date(ctx.now()).toISOString(),
    company: f.company ?? '', location: f.location ?? '', remote: f.remote ?? false,
    salaryText: f.salaryText ?? null, postedAt, applyUrl: f.url,
    ...(f.experience ? { experience: f.experience } : {}), ...(f.skills?.length ? { skills: f.skills } : {}),
    ...(f.employmentType ? { employmentType: f.employmentType } : {}), ...(f.postedText ? { postedText: f.postedText } : {}), ...(f.portalJobId ? { portalJobId: f.portalJobId } : {})
  }
}
