import { DatabaseSync } from 'node:sqlite'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { scoreJob, type MatchProfile } from '../../All-Scrapping/jobs-scrapper/shared-jobportal'
import type { FeedItem, FeedKind } from '../../shared/report-feed'
import { dedupeFeed } from '../../shared/report-feed'

type Raw = Record<string, unknown>
const str = (v: unknown, max = 400): string => (typeof v === 'string' ? v.slice(0, max) : '')
const ms = (v: unknown): number | null => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : null }
const nameOf = (site: string): string => site.replace(/^(jb|ld)-/, '').replace(/[-_]+/g, ' ')

/** A job or lead from a scraper's saved list. `p` scores jobs the way the Naukri page does; without a profile there is no score, never a made-up one. */
export function itemOf(raw: Raw, site: string, p: MatchProfile | null, applied: ReadonlySet<string> = new Set()): FeedItem | null {
  const title = str(raw.title, 200).trim(); const url = str(raw.url, 600) || str(raw.applyUrl, 600)
  if (!title || !url) return null
  const org = str(raw.company, 120) || nameOf(site)
  const job = { ...raw, title, company: org, location: str(raw.location, 120), remote: raw.remote === true, skills: Array.isArray(raw.skills) ? (raw.skills as unknown[]).filter((x): x is string => typeof x === 'string') : [], experience: str(raw.experience, 40) || undefined, postedText: str(raw.postedText, 40) || undefined } as Parameters<typeof scoreJob>[0]
  const m = p ? scoreJob(job, p) : null
  const posted = ms(raw.postedAt) ?? ms(raw.publishedAt)
  const seen = ms(raw.fetchedAt) ?? ms(raw.firstSeen) ?? Date.now()
  return { id: str(raw.hash, 40) || url, title, org, url, source: nameOf(site), location: job.location, remote: job.remote, salary: str(raw.salaryText, 80) || null, snippet: str(raw.snippet, 400), ...(job.experience ? { experience: job.experience } : {}), postedAt: posted, seenAt: seen, score: m ? m.score : null, why: m?.reasons ?? [], applied: applied.has(url) }
}

export interface FeedSources {
  /** Documents `items/<site>.json` of the scrapers (read-only). */
  items: () => Array<{ site: string; json: string }>
  /** The jobs the Naukri flow saved (with its own score), or []. */
  naukri: () => Raw[]
  profile: () => MatchProfile | null
  /** What the scores are based on, in words for the page. */
  basis?: () => string
}
const isLead = (site: string): boolean => site.startsWith('ld-')

/** What was made of each list last time: a list whose text, profile and applied marks did not change is not parsed or scored again (B-15: 250-575 ms every 5 minutes on 1,500 lists). */
export interface FeedCache { parsed: number; size: () => number; get: (key: string, sig: string) => FeedItem[] | null; set: (key: string, sig: string, items: FeedItem[]) => void; keep: (keys: ReadonlySet<string>) => void }
export function createFeedCache(): FeedCache {
  const m = new Map<string, { sig: string; items: FeedItem[] }>()
  const c: FeedCache = { parsed: 0, size: () => m.size, get: (k, sig) => (m.get(k)?.sig === sig ? m.get(k)!.items : null), set: (k, sig, items) => { m.set(k, { sig, items }) }, keep: (keys) => { for (const k of m.keys()) if (!keys.has(k)) m.delete(k) } }
  return c
}

/** Every job (or lead) every source has, de-duplicated. Naukri's own entries carry its score and applied mark. */
export function buildFeed(kind: FeedKind, src: FeedSources, cache?: FeedCache): FeedItem[] {
  const p = src.profile(); const out: FeedItem[] = []
  const nk = kind === 'jobs' ? src.naukri() : []
  const applied = new Set(nk.filter((j) => j.appliedAt).map((j) => str(j.url, 600)))
  const seen = new Set<string>(); const sig = `${JSON.stringify(p)}|${[...applied].sort().join(',')}` // what a list's items depend on besides its own text
  for (const j of nk) { const it = itemOf({ ...j, company: j.company, fetchedAt: j.firstSeen }, 'naukri', p, applied); if (it) { it.score = typeof j.score === 'number' ? j.score : it.score; if (Array.isArray(j.reasons)) it.why = (j.reasons as unknown[]).map(String); out.push(it) } }
  for (const { site, json } of src.items()) {
    if (isLead(site) !== (kind === 'leads')) continue
    const key = `${kind}|${site}`; seen.add(key)
    const hit = cache?.get(key, `${sig}|${json}`); if (hit) { out.push(...hit); continue }
    let arr: unknown; try { arr = JSON.parse(json) } catch { continue }
    if (!Array.isArray(arr)) continue
    if (kind === 'jobs' && !(arr[0] && typeof arr[0] === 'object' && 'company' in (arr[0] as object))) continue // a news list is not a job list
    if (cache) cache.parsed++
    const mine: FeedItem[] = []; for (const r of arr as Raw[]) { const it = itemOf(r, site, p, applied); if (it) mine.push(it) }
    cache?.set(key, `${sig}|${json}`, mine); out.push(...mine)
  }
  cache?.keep(seen)
  return dedupeFeed(out)
}

/** The real sources, read-only: the scrapers' database and the Naukri state file. */
export function realSources(userData: string): FeedSources {
  const dbFile = join(userData, 'website-scrapers.db')
  return {
    items: () => {
      if (!existsSync(dbFile)) return []
      const db = new DatabaseSync(dbFile, { readOnly: true })
      try { return (db.prepare("SELECT key, value FROM kv WHERE key LIKE 'items/%'").all() as Array<{ key: string; value: string }>).map((r) => ({ site: r.key.slice(6).replace(/\.json$/, ''), json: r.value })) } finally { db.close() }
    },
    naukri: () => { try { const s = JSON.parse(readFileSync(join(userData, 'naukri', 'state.json'), 'utf8')) as { jobs?: Raw[]; applied?: Record<string, string> }; return (s.jobs ?? []).filter((j) => !j.closed).map((j) => ({ ...j, appliedAt: s.applied?.[str(j.key)] ?? null })) } catch { return [] } },
    profile: () => profileOf(userData).match,
    basis: () => profileOf(userData).basis
  }
}

const readJson = <T>(file: string): T | null => { try { return JSON.parse(readFileSync(file, 'utf8')) as T } catch { return null } }

/** The owner's job profile; else one made from the Naukri search words ("python-developer" wants "python developer"). Never invented beyond what the owner wrote. */
export function profileOf(userData: string): { match: MatchProfile | null; basis: string } {
  const own = readJson<{ match?: MatchProfile }>(join(userData, 'job-profile.json'))?.match
  if (own) return { match: own, basis: 'your job profile' }
  const searches = readJson<{ settings?: { searches?: string[] } }>(join(userData, 'naukri', 'state.json'))?.settings?.searches ?? []
  const wanted = [...new Set(searches.map((x) => x.replace(/[-_]+/g, ' ').trim().toLowerCase()).filter(Boolean))]
  if (!wanted.length) return { match: null, basis: 'none: no job profile and no Naukri search words, so jobs are shown newest first' }
  const skills = [...new Set(wanted.flatMap((w) => w.split(' ')).filter((w) => w.length > 2 && !['engineer', 'developer', 'analyst', 'scientist'].includes(w)))]
  return { match: { wanted, skills, experienceYears: 0, locations: [], remoteOk: true }, basis: `your Naukri search words (${wanted.slice(0, 4).join(', ')}${wanted.length > 4 ? '…' : ''}); add a job profile for a sharper fit` }
}
