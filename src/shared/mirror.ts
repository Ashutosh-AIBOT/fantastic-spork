import type { ActivityEvent } from './card-activity'
import { localDay, type WorkEvent } from './report-centre'

/** Orbit Mirror: the owner's day, looked at. The digest is built from the activity logs WITHOUT any AI (so a whole day costs no tokens); the agent only reads the digest. */
export interface Digest {
  day: string; generatedAt: number; events: number; humanEvents: number; agentEvents: number; cards: number
  byHour: number[]; byKind: Record<string, number>; topCards: Array<{ cardId: string; n: number }>
  /** Which agent did how much: the MCP caller's name (`hermes`), or `ask-xomni` for a question answered in a card. */
  agents: Record<string, number>
  /** What each agent did: tool, how many times, at which hours, how many failed. */
  /** How many agent calls failed. */
  agentFailures: number
  agentActs: Array<{ who: string; what: string; n: number; hours: number[]; errors: number; /** The first error text seen. */ why?: string }>
  /** What started runs: `schedule`, `scraper-read-now`… with how many times. */
  triggers: Record<string, number>
  window: { minimize: number; maximize: number; restore: number; fullscreen: number }
  errors: Array<{ message: string; n: number; firstAt: number; lastAt: number; cardId: string }>
  slow: Array<{ what: string; ms: number; at: number }>
  gaps: Array<{ from: number; to: number; minutes: number }>
  work: { done: number; open: number; missed: number; scrapes: number; learning: number }
  firstAt: number | null; lastAt: number | null
}
export interface Finding { id: string; title: string; detail: string; evidence: string; kind: 'error' | 'gap' | 'slow' | 'agent' | 'window' | 'work' }
export type ImproveStatus = 'new' | 'doing' | 'done' | 'ignored'
export interface Improvement { id: string; text: string; why: string; who: 'owner' | 'agent' | 'code'; status: ImproveStatus; day: string; addedAt: number; updatedAt: number; by: string; note?: string }

const HUMAN = new Set(['click', 'dblclick', 'contextmenu', 'key', 'edit', 'open', 'close', 'dwell'])
const hm = (t: number): string => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
const clip = (s: string, n: number): string => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
export const GAP_MIN = 90

/** The digest of one local day from the events of a person's cards and the work journal. Pure. */
export function buildDigest(day: string, events: readonly ActivityEvent[], work: readonly WorkEvent[], now = Date.now()): Digest {
  const mine = events.filter((e) => localDay(e.t) === day).sort((a, b) => a.t - b.t)
  const byHour = Array.from({ length: 24 }, () => 0); const byKind: Record<string, number> = {}; const cards = new Map<string, number>(); const agents: Record<string, number> = {}; const acts = new Map<string, { who: string; what: string; n: number; hours: Set<number>; errors: number; why?: string }>(); const triggers: Record<string, number> = {}; let agentFailures = 0
  const win = { minimize: 0, maximize: 0, restore: 0, fullscreen: 0 }; const errs = new Map<string, Digest['errors'][number]>(); const slow: Digest['slow'] = []
  let human = 0; let agent = 0
  for (const e of mine) {
    byHour[new Date(e.t).getHours()]!++; byKind[e.kind] = (byKind[e.kind] ?? 0) + 1; cards.set(e.cardId, (cards.get(e.cardId) ?? 0) + 1)
    if (HUMAN.has(e.kind) && e.source?.layer !== 'agent') human++
    if (e.kind === 'agent' || e.source?.layer === 'agent') {
      agent++
      // The app writes every MCP call as "[info] agent mcp:<caller> · <tool> · <status>" (the log bridge); a question answered in a card is "Q: …", "from …" or "-> …".
      const call = /^\[(\w+)\] agent (\S+) · ([\w.-]+) · (\w+)(?: ×(\d+))?(?: · (.{1,160}))?/.exec(e.detail ?? ''); const chat = /^(Q:|from |-> )/.test(e.detail ?? '')
      const who = call ? call[2]!.replace(/^mcp:/, '') : e.source?.layer === 'agent' && e.source.method ? e.source.method : chat ? 'ask-xomni' : /^(\w[\w-]*)/.exec(e.detail ?? '')?.[1] ?? 'agent'; agents[who] = (agents[who] ?? 0) + 1
      if (call) { const k = `${who}|${call[3]}`; const a = acts.get(k) ?? { who, what: call[3]!, n: 0, hours: new Set<number>(), errors: 0, why: undefined as string | undefined }; const times = Number(call[5] ?? 1) || 1; a.n += times; a.hours.add(new Date(e.t).getHours()); if (call[4] === 'error' || e.outcome === 'error') { a.errors += times; agentFailures += times; a.why ??= call[6] } acts.set(k, a) }
    }
    const trig = e.source?.method === 'schedule fire' ? 'schedule' : /^trigger:(.+)$/.exec(e.source?.method ?? '')?.[1]; if (trig) triggers[trig] = (triggers[trig] ?? 0) + 1
    const d = e.detail ?? ''
    if (/^window: minimi[sz]ed/i.test(d)) win.minimize++; else if (/^window: maximi[sz]ed/i.test(d)) win.maximize++; else if (/^window: restored/i.test(d)) win.restore++; else if (/^window: .*full ?screen/i.test(d)) win.fullscreen++
    if (e.kind === 'error' || e.outcome === 'error') { const m = clip(e.error?.message ?? d ?? 'error', 160); const k = `${e.cardId}|${m}`; const c = errs.get(k); if (c) { c.n++; c.lastAt = e.t } else errs.set(k, { message: m, n: 1, firstAt: e.t, lastAt: e.t, cardId: e.cardId }) }
    if ((e.durationMs ?? 0) > 15_000) slow.push({ what: clip(d || e.kind, 100), ms: e.durationMs!, at: e.t })
  }
  const gaps: Digest['gaps'] = []
  const active = mine.filter((e) => { const h = new Date(e.t).getHours(); return h >= 7 && h < 23 && HUMAN.has(e.kind) })
  for (let i = 1; i < active.length; i++) { const m = Math.round((active[i]!.t - active[i - 1]!.t) / 60_000); if (m >= GAP_MIN) gaps.push({ from: active[i - 1]!.t, to: active[i]!.t, minutes: m }) }
  const w = work.filter((e) => localDay(e.t) === day); const tasks = new Map<string, string>(); for (const e of w) if (e.kind === 'task') tasks.set(e.taskId ?? e.id, e.status)
  const count = (s: string): number => [...tasks.values()].filter((x) => x === s).length
  return {
    day, generatedAt: now, events: mine.length, humanEvents: human, agentEvents: agent, cards: cards.size, byHour, byKind,
    topCards: [...cards].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([cardId, n]) => ({ cardId, n })), agents, agentFailures, agentActs: [...acts.values()].sort((a, b) => b.n - a.n).slice(0, 12).map(({ why, ...a }) => ({ ...a, hours: [...a.hours].sort((x, y) => x - y), ...(why ? { why } : {}) })), triggers, window: win,
    errors: [...errs.values()].sort((a, b) => b.n - a.n).slice(0, 10), slow: slow.sort((a, b) => b.ms - a.ms).slice(0, 5), gaps: gaps.sort((a, b) => b.minutes - a.minutes).slice(0, 5),
    work: { done: count('done'), open: count('open'), missed: count('missed'), scrapes: w.filter((e) => e.kind === 'scrape').length, learning: w.filter((e) => e.source === 'knowledge-desk').length },
    firstAt: mine[0]?.t ?? null, lastAt: mine.at(-1)?.t ?? null
  }
}

/** What stands out, by rule (no AI): repeated errors with their time and card, long idle gaps, slow actions, many window changes, tasks left open. Each has its evidence. */
export function findingsOf(d: Digest): Finding[] {
  const out: Finding[] = []
  for (const e of d.errors.filter((x) => x.n >= 2).slice(0, 5)) out.push({ id: `err-${e.cardId}-${e.message}`.slice(0, 80), kind: 'error', title: `Error repeated ${e.n} times: ${clip(e.message, 80)}`, detail: `On ${e.cardId}, first at ${hm(e.firstAt)}, last at ${hm(e.lastAt)}.`, evidence: `${e.n} events` })
  for (const g of d.gaps.slice(0, 2)) out.push({ id: `gap-${hm(g.from)}`, kind: 'gap', title: `No activity from ${hm(g.from)} to ${hm(g.to)} (${Math.round(g.minutes / 6) / 10} h)`, detail: 'Nothing was planned or done in this time.', evidence: `${g.minutes} minutes` })
  for (const s of d.slow.slice(0, 3)) out.push({ id: `slow-${s.at}`, kind: 'slow', title: `Slow: ${s.what} took ${Math.round(s.ms / 1000)} s`, detail: `At ${hm(s.at)}.`, evidence: `${s.ms} ms` })
  for (const a of d.agentActs.filter((x) => x.errors >= 2).slice(0, 3)) out.push({ id: `agent-${a.who}-${a.what}`, kind: 'agent', title: `${a.who}: ${a.what} failed ${a.errors} of ${a.n} times`, detail: `Called at ${a.hours.map((h) => `${String(h).padStart(2, '0')}:00`).join(', ')}.${a.why ? ` Error: ${a.why}` : ''}`, evidence: `${a.errors}/${a.n}` })
  const w = d.window.minimize + d.window.maximize + d.window.restore
  if (w >= 10) out.push({ id: 'window', kind: 'window', title: `The window changed size ${w} times`, detail: `${d.window.minimize} minimised, ${d.window.maximize} maximised, ${d.window.restore} restored. If you did not do these, something is touching the window.`, evidence: `${w} events` })
  if (d.work.open + d.work.missed > 0) out.push({ id: 'tasks', kind: 'work', title: `${d.work.open} tasks still open and ${d.work.missed} missed`, detail: 'From today\'s plan on Xomni Work.', evidence: `${d.work.done} done` })
  return out
}

/** The same advice written two ways is one advice. */
export const improvementKey = (t: string): string => t.toLowerCase().replace(/\d+/g, '#').replace(/[^a-z#]+/g, ' ').trim().slice(0, 90)

/** Rule-made improvements for the findings (the agent adds its own). Each says who should act. */
export function rulesImprove(f: readonly Finding[]): Array<{ text: string; why: string; who: Improvement['who'] }> {
  return f.flatMap((x): Array<{ text: string; why: string; who: Improvement['who'] }> => x.kind === 'error' ? [{ text: `Fix the repeated error: ${x.title.replace(/^Error repeated \d+ times: /, '')}`, why: `${x.title}. ${x.detail}`, who: 'code' }]
    : x.kind === 'gap' ? [{ text: 'Put a timed task into the long idle gap of the day plan', why: `${x.title}. ${x.detail}`, who: 'agent' }]
    : x.kind === 'slow' ? [{ text: `Speed up: ${x.title.replace(/^Slow: /, '').replace(/ took \d+ s$/, '')}`, why: `${x.title}. ${x.detail}`, who: 'code' }]
    : x.kind === 'window' ? [{ text: 'Find what changes the window size without you', why: `${x.title}. ${x.detail}`, who: 'owner' }]
    : x.kind === 'agent' ? [{ text: `Fix the failing agent tool: ${x.title.replace(/ failed \d+ of \d+ times$/, '')}`, why: `${x.title}. ${x.detail}`, who: 'code' }]
    : x.kind === 'work' ? [{ text: 'Finish or re-plan the tasks left open yesterday before making new ones', why: `${x.title}. ${x.detail}`, who: 'owner' }] : [])
}

/** Merges new advice into the list: an advice already there in any state (new, doing, done, ignored) is NOT added again, so what you already did is never suggested twice. */
export function mergeImprovements(list: readonly Improvement[], add: ReadonlyArray<{ text: string; why: string; who: Improvement['who'] }>, day: string, by: string, now: number): { list: Improvement[]; added: Improvement[] } {
  const keys = new Set(list.map((i) => improvementKey(i.text))); const added: Improvement[] = []
  for (const a of add) {
    const k = improvementKey(a.text); if (!k || keys.has(k)) continue
    keys.add(k); added.push({ id: `${now.toString(36)}${added.length}`, text: a.text.slice(0, 240), why: a.why.slice(0, 600), who: a.who, status: 'new', day, addedAt: now, updatedAt: now, by })
  }
  return { list: [...list, ...added], added }
}

/** What the Mirror pages receive. */
export interface AnalysisView { day: string; personId: string; generatedAt: number; by: string; digest: Digest; findings: Finding[]; summary: string; added: string[]; agentError?: string }
export interface MirrorSettingsView { time: string; agent: boolean; engine: 'hermes' | 'agy' | 'claude' | 'openclaw' }
export interface MirrorView { day: string | null; days: string[]; analysis: AnalysisView | null; improvements: Improvement[]; settings: MirrorSettingsView }
