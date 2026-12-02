import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import type { ActivityEvent } from '../../shared/card-activity'
import { isDay, localDay, type WorkEvent } from '../../shared/report-centre'
import { buildDigest, findingsOf, mergeImprovements, rulesImprove, type Digest, type Finding, type Improvement, type ImproveStatus } from '../../shared/mirror'

export interface Analysis { day: string; personId: string; generatedAt: number; by: 'rules' | string; digest: Digest; findings: Finding[]; summary: string; added: string[]; agentError?: string }
export interface MirrorSettings { time: string; agent: boolean; engine: 'hermes' | 'agy' | 'claude' | 'openclaw' }
export interface MirrorDeps {
  dir: string
  /** Every event of the person's cards on that local day. */
  events: (personId: string, day: string) => ActivityEvent[]
  work: (day: string) => WorkEvent[]
  /** One agent call (the engine of the day brain); absent = rules only. */
  ask?: (engine: MirrorSettings['engine'], prompt: string) => Promise<string>
  people: () => string[]
  guard?: () => { ok: boolean; why: string }
  record?: (e: { kind: 'note'; title: string; detail?: string; source: string }) => void
  now?: () => number
}
const DEFAULTS: MirrorSettings = { time: '23:30', agent: true, engine: 'hermes' }
const SAFE = /^[a-z0-9-]{1,80}$/i
const STATUS: readonly ImproveStatus[] = ['new', 'doing', 'done', 'ignored']

const PROMPT = (digest: Digest, findings: Finding[], known: string[]): string => `You are Orbit Mirror, the analyst of the owner's day in their Cosmic app. Below is the day's DIGEST (counts built from the logs) and the FINDINGS found by rules. Do not invent anything that is not in them.
Reply with ONLY this JSON: {"summary": "<=600 chars: what was explored most, what worked, what broke and when, which agent did what", "improvements": [{"text": "one concrete improvement", "why": "the evidence from the digest", "who": "owner|agent|code"}]}
At most 4 improvements, and none that repeat these already-known ones: ${JSON.stringify(known.slice(0, 15))}.
DIGEST: ${JSON.stringify({ ...digest, topCards: digest.topCards.slice(0, 5) })}
FINDINGS: ${JSON.stringify(findings.map((f) => f.title))}`

/** Pulls {summary, improvements} out of an agent reply that may have text or a code fence around it. */
export function parseAgentReply(reply: string): { summary: string; improvements: Array<{ text: string; why: string; who: Improvement['who'] }> } | null {
  const m = /```(?:json)?\s*([\s\S]*?)```/i.exec(reply); const body = (m?.[1] ?? reply).trim(); const i = body.indexOf('{'); const j = body.lastIndexOf('}')
  if (i < 0 || j <= i) return null
  try {
    const o = JSON.parse(body.slice(i, j + 1)) as { summary?: unknown; improvements?: unknown }
    const imps = (Array.isArray(o.improvements) ? o.improvements : []).flatMap((x): Array<{ text: string; why: string; who: Improvement['who'] }> => { const r = x as Record<string, unknown>; const text = typeof r.text === 'string' ? r.text.trim() : ''; if (text.length < 8) return []; return [{ text, why: typeof r.why === 'string' ? r.why : '', who: r.who === 'owner' || r.who === 'code' ? r.who : 'agent' }] }).slice(0, 4)
    return { summary: typeof o.summary === 'string' ? o.summary.trim().slice(0, 700) : '', improvements: imps }
  } catch { return null }
}

/** Orbit Mirror: once a day (and on request) it builds the digest of a person's day, finds what stands out by rule, lets one agent call add a summary and advice, and keeps the advice with its status so what was done is never suggested again. */
export class MirrorService {
  private running = false
  constructor(private readonly d: MirrorDeps) {}
  private now = (): number => (this.d.now ?? Date.now)()
  private home(p: string): string { if (!SAFE.test(p)) throw new Error('bad person id'); return join(this.d.dir, p) }
  settings(): MirrorSettings { try { return { ...DEFAULTS, ...(JSON.parse(readFileSync(join(this.d.dir, 'settings.json'), 'utf8')) as Partial<MirrorSettings>) } } catch { return { ...DEFAULTS } } }
  setSettings(p: Partial<MirrorSettings>): MirrorSettings {
    const s = this.settings(); const next: MirrorSettings = { time: typeof p.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.time) ? p.time : s.time, agent: typeof p.agent === 'boolean' ? p.agent : s.agent, engine: (['hermes', 'agy', 'claude', 'openclaw'] as const).find((e) => e === p.engine) ?? s.engine }
    mkdirSync(this.d.dir, { recursive: true, mode: 0o700 }); atomicWriteFileSync(join(this.d.dir, 'settings.json'), JSON.stringify(next), { mode: 0o600 }); return next
  }
  analysis(p: string, day: string): Analysis | null { try { const f = join(this.home(p), `${day}.json`); return isDay(day) && existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Analysis) : null } catch { return null } }
  days(p: string): string[] { try { return readdirSync(this.home(p)).map((n) => n.replace(/\.json$/, '')).filter(isDay).sort().reverse() } catch { return [] } }
  improvements(p: string): Improvement[] { try { const f = join(this.home(p), 'improvements.json'); return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Improvement[]) : [] } catch { return [] } }
  private saveImprovements(p: string, l: Improvement[]): void { mkdirSync(this.home(p), { recursive: true, mode: 0o700 }); atomicWriteFileSync(join(this.home(p), 'improvements.json'), JSON.stringify(l, null, 1), { mode: 0o600 }) }

  /** Appends improvement proposals from per-card evening research into `improvements.json`. */
  appendCardImprovements(p: string, advice: Array<{ text: string; why: string; who: Improvement['who'] }>, day: string, by: string): Improvement[] {
    const merged = mergeImprovements(this.improvements(p), advice, day, by, this.now())
    this.saveImprovements(p, merged.list)
    return merged.added
  }

  /** The owner or an agent marks advice: doing, done, ignored (or new again), with a note and the time. */
  mark(p: string, id: string, status: ImproveStatus, note: string | undefined, by: string): Improvement {
    if (!STATUS.includes(status)) throw new Error(`status must be one of: ${STATUS.join(', ')}`)
    const l = this.improvements(p); const i = l.find((x) => x.id === id); if (!i) throw new Error(`No improvement "${id}".`)
    const next = { ...i, status, updatedAt: this.now(), by, ...(note ? { note: note.slice(0, 400) } : {}) }
    this.saveImprovements(p, l.map((x) => (x.id === id ? next : x))); return next
  }

  /** Analyses one day of one person. With `agent` the one agent call adds a summary and advice; any failure of it is noted and the rule result stays. */
  async run(p: string, day: string, o: { agent?: boolean } = {}): Promise<Analysis> {
    const now = this.now(); const digest = buildDigest(day, this.d.events(p, day), this.d.work(day), now); const findings = findingsOf(digest)
    let by: Analysis['by'] = 'rules'; let summary = ''; let agentError: string | undefined; let advice = rulesImprove(findings)
    const s = this.settings()
    if ((o.agent ?? s.agent) && this.d.ask && digest.events > 0) {
      try {
        const reply = await this.d.ask(s.engine, PROMPT(digest, findings, this.improvements(p).map((i) => i.text))); const r = parseAgentReply(reply)
        if (!r) agentError = 'The agent did not answer in the expected form.'; else { summary = r.summary; advice = [...advice, ...r.improvements]; by = s.engine }
      } catch (e) { agentError = e instanceof Error ? e.message : String(e) }
    }
    const merged = mergeImprovements(this.improvements(p), advice, day, by, now); this.saveImprovements(p, merged.list)
    const a: Analysis = { day, personId: p, generatedAt: now, by, digest, findings, summary: summary || `${digest.events} events on ${digest.cards} cards; ${findings.length} things stood out.`, added: merged.added.map((x) => x.id), ...(agentError ? { agentError } : {}) }
    mkdirSync(this.home(p), { recursive: true, mode: 0o700 }); atomicWriteFileSync(join(this.home(p), `${day}.json`), JSON.stringify(a), { mode: 0o600 })
    this.d.record?.({ kind: 'note', title: `Orbit Mirror analysed ${day}: ${digest.events} events, ${findings.length} findings, ${merged.added.length} new improvements`, detail: agentError, source: 'mirror' })
    return a
  }

  /** Every few minutes: after the daily time, the day that has no analysis yet (today after 23:30, else yesterday: so a laptop that was off at 23:30 catches up in the morning). */
  async tick(): Promise<Analysis[]> {
    if (this.running) return []
    const g = this.d.guard?.(); if (g && !g.ok) return []
    this.running = true; const out: Analysis[] = []
    try {
      const now = this.now(); const d = new Date(now); const cur = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      const day = cur >= this.settings().time ? localDay(now) : localDay(now - 86_400_000)
      for (const p of this.d.people()) { if (this.analysis(p, day)) continue; if (this.d.events(p, day).length === 0) continue; out.push(await this.run(p, day)) }
    } finally { this.running = false }
    return out
  }
}
