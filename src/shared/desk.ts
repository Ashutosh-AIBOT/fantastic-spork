import { localDay } from './report-centre'

/** The Knowledge Desk: what a profile's agents kept, by kind. News = today's items that touch the goals; important = matters for the field (kept for all time); critical = changes how the agent should act. */
export const DESK_KINDS = ['news', 'important', 'critical'] as const
export type DeskKind = (typeof DESK_KINDS)[number]
export interface DeskItem { id: string; kind: DeskKind; title: string; summary: string; url: string; source: string; addedBy: string; reason: string; score: number; addedAt: number; day: string; publishedAt?: number }

const text = (v: unknown, n: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '')
/** A web address or an internal one (`cosmic://chat/…`, `cosmic://agent/…`): internal ones let a chat answer or an agent's note be kept without a link. */
export const validAddress = (u: string): boolean => /^https?:\/\/[^\s]+$/i.test(u) || /^cosmic:\/\/[a-z0-9._\/-]{1,150}$/i.test(u)
export const deskId = (url: string, title: string): string => { let h = 5381; for (const c of `${url.toLowerCase().replace(/[#?].*$/, '').replace(/\/$/, '')}|${title.toLowerCase()}`) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h.toString(36) }

/** A kept item from untrusted input (an agent's call, a scraped item). */
export function cleanDeskItem(raw: unknown, now: number, by: string): { ok: true; item: DeskItem } | { ok: false; error: string } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const kind = DESK_KINDS.find((k) => k === r.kind)
  if (!kind) return { ok: false, error: `kind must be one of: ${DESK_KINDS.join(', ')}.` }
  const title = text(r.title, 200); if (title.length < 3) return { ok: false, error: 'Give a real title.' }
  const url = text(r.url, 600) || `cosmic://agent/${by.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'agent'}/${Date.now().toString(36)}`
  if (!validAddress(url)) return { ok: false, error: 'The address must be a web link (http/https) or cosmic://…' }
  const pub = typeof r.publishedAt === 'number' && Number.isFinite(r.publishedAt) ? r.publishedAt : undefined
  return { ok: true, item: { id: deskId(url, title), kind, title, summary: text(r.summary, 1200), url, source: text(r.source, 80) || by, addedBy: text(r.addedBy, 40) || by, reason: text(r.reason, 400) || 'added by ' + by, score: typeof r.score === 'number' ? Math.max(0, Math.min(100, Math.round(r.score))) : 50, addedAt: now, day: localDay(now), ...(pub ? { publishedAt: pub } : {}) } }
}

const STOP = new Set('this that with from have will your their about which would could should there where when what into over than then them they been were also more most such only some very just like make made need want help using used build create based work works working'.split(' '))
/** The words that stand for a person's interests: the significant words of their goals and the words of the roles they chose. */
export function interestOf(goals: string, roles: readonly string[] = []): string[] {
  const words = `${goals} ${roles.join(' ')}`.toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length > 3 && !STOP.has(w))
  const n = new Map<string, number>(); for (const w of words) n.set(w, (n.get(w) ?? 0) + 1)
  return [...n.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 60).map(([w]) => w)
}
const CRITICAL = /\b(deadline|scam|fraud|breach|vulnerabilit\w*|recall|banned|ban on|regulation|sanction\w*|outage|layoffs?|shut ?down|deprecat\w*|breaking|emergency|lawsuit|closing soon|last date|expires?)\b/i

/** The importance gate: costs no tokens. An item is kept only when it touches the person's interests; `critical` needs a warning word as well. The reason is stored with it. */
export function gateItem(i: { title: string; snippet?: string }, interest: readonly string[]): { keep: boolean; kind: DeskKind; score: number; reason: string } {
  const title = ` ${i.title.toLowerCase()} `; const snip = ` ${(i.snippet ?? '').toLowerCase()} `
  const inTitle = interest.filter((w) => title.includes(w)); const inSnip = interest.filter((w) => !inTitle.includes(w) && snip.includes(w))
  const score = inTitle.length * 3 + inSnip.length
  const warn = CRITICAL.exec(`${i.title} ${i.snippet ?? ''}`)?.[0]
  if (score < 3) return { keep: false, kind: 'news', score, reason: 'does not touch your goals' }
  const why = `matches your goals: ${[...inTitle, ...inSnip].slice(0, 5).join(', ')}`
  if (warn && score >= 4) return { keep: true, kind: 'critical', score: Math.min(100, 60 + score * 3), reason: `${why}; warning word: ${warn.toLowerCase()}` }
  if (score >= 6) return { keep: true, kind: 'important', score: Math.min(95, 40 + score * 4), reason: why }
  return { keep: true, kind: 'news', score: Math.min(60, 20 + score * 5), reason: why }
}

/** The result of one learning pass, as the pages show it. */
export interface LearnResultView { personId: string; at: number; read: number; kept: number; byKind: Record<DeskKind, number>; skipped?: string; agent?: 'off' | 'used' | 'budget' | 'invalid' | 'error' | 'none'; tokens?: number }
