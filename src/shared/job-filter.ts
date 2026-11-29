import type { JobPrefs } from './scraper-control'
import type { FeedItem } from './report-feed'

const norm = (s: string): string => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9+#.]+/g, ' ').replace(/\s+/g, ' ').trim()
/** Level II / III / IV in a title: those jobs usually want 2+ years (shown only to someone who accepts more than a year). */
const LEVEL = /\b(ii|iii|iv)\b/
const SENIOR = /\b(senior|sr|lead|staff|principal|head|director|manager|architect|vp|chief|expert)\b/
const FILLER = new Set(['and', 'of', 'the', 'for', 'engineer', 'developer'])

/** The role a title matches: the whole role phrase is in the title, or every meaningful word of the role is ("AI/ML Engineer" matches "ML and AI Engineer"). */
export function roleOf(title: string, roles: readonly string[]): string | null {
  const t = ` ${norm(title)} `
  let best: { role: string; len: number } | null = null // the most specific role wins ("Generative AI Engineer" over "AI Engineer")
  for (const r of roles) {
    const p = norm(r.replace(/\(.*?\)/g, ''))
    if (!p || (best && p.length <= best.len)) continue
    const words = p.split(' ').filter((w) => !FILLER.has(w))
    const kind = /\b(engineer|developer)\b/.test(p) ? /\b(engineer|developer|engineering|programmer)\b/.test(t) : true
    if (t.includes(` ${p} `) || (words.length >= 2 && kind && words.every((w) => t.includes(` ${w} `) || t.includes(` ${w}s `)))) best = { role: r, len: p.length }
  }
  return best?.role ?? null
}

/** The years a job asks for: "1-3 Yrs", "3+ years", "5 years of experience" → [min, max]. null when it says nothing usable. */
export function yearsOf(text: string): [number, number] | null {
  const t = text.toLowerCase()
  const range = /(\d+)\s*(?:-|–|to)\s*(\d+)\s*\+?\s*(?:yrs?|years?)/.exec(t)
  if (range) return [Number(range[1]), Number(range[2])]
  const plus = /(\d+)\s*\+\s*(?:yrs?|years?)/.exec(t) ?? /(?:minimum|min\.?|at least)\s*(\d+)\s*(?:yrs?|years?)/.exec(t)
  if (plus) return [Number(plus[1]), 99]
  const one = /(\d+)\s*(?:yrs?|years?)\s*(?:of\s*)?(?:experience|exp)/.exec(t)
  return one ? [Number(one[1]), Number(one[1])] : null
}

export type HideReason = 'role' | 'experience' | 'seniority' | 'remote' | 'skip' | 'place'
export interface Verdict { keep: boolean; reason?: HideReason; note?: string; role?: string }

/** One job against one person's choices. A job is hidden only for a stated reason; one that does not say how many years it wants is kept and marked. */
export function judgeJob(j: Pick<FeedItem, 'title' | 'snippet' | 'experience' | 'remote' | 'location' | 'org'>, p: JobPrefs): Verdict {
  const hay = norm(`${j.title} ${j.org} ${j.snippet}`)
  if (p.skipWords.some((w) => w && hay.includes(norm(w)))) return { keep: false, reason: 'skip' }
  if (p.remoteOnly && !j.remote) return { keep: false, reason: 'remote' }
  if (p.places.length && !j.remote && !p.places.some((x) => norm(j.location).includes(norm(x)))) return { keep: false, reason: 'place' }
  const role = p.roles.length ? roleOf(j.title, p.roles) : null
  if (p.roles.length && !role) return { keep: false, reason: 'role' }
  const field = j.experience ? yearsOf(j.experience) ?? ((m) => (m ? ([Number(m[1]), Number(m[1])] as [number, number]) : null))(/^\s*(\d+)\s*\+?\s*(?:yrs?|years?)/i.exec(j.experience)) : null
  const stated = field ?? yearsOf(`${j.title} ${j.snippet}`)
  if (stated) return stated[0] > p.maxYears ? { keep: false, reason: 'experience' } : { keep: true, role: role ?? undefined }
  if (p.maxYears <= 2 && SENIOR.test(norm(j.title))) return { keep: false, reason: 'seniority' }
  if (p.maxYears <= 1 && LEVEL.test(norm(j.title))) return { keep: false, reason: 'seniority' }
  return { keep: true, role: role ?? undefined, note: 'experience not stated' }
}

/** Applies the person's choices to the feed; says how many were hidden and why (the page shows it, so nothing disappears silently). */
export function applyPrefs(items: readonly FeedItem[], p: JobPrefs): { items: FeedItem[]; hidden: Record<HideReason, number> } {
  const hidden: Record<HideReason, number> = { role: 0, experience: 0, seniority: 0, remote: 0, skip: 0, place: 0 }
  const out: FeedItem[] = []
  for (const i of items) { const v = judgeJob(i, p); if (v.keep) out.push(v.note || v.role ? { ...i, note: v.note, why: v.role ? [`Role: ${v.role}`, ...i.why] : i.why } : i); else hidden[v.reason!]++ }
  return { items: out, hidden }
}
