import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ActivityEvent } from '../../shared/card-activity'
import type { CardLevelId } from '../../shared/card-levels'
import { buildDigest, findingsOf, rulesImprove, type Improvement } from '../../shared/mirror'
import { localDay } from '../../shared/report-centre'
import type { ApprovalQueue } from '../card-control/approvals'
import type { ToolContext } from '../card-control/types'
import type { DeskStore } from '../knowledge-desk/store'
import type { MemPalaceBridge } from '../mempalace-bridge/client'
import { deriveWing } from '../mempalace-bridge/wings'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { syncEveningResearchToCard } from '../skills-evolution/evening-sync'
import { parseAgentReply, type MirrorService } from './service'

export interface EveningCardTarget {
  cardId: string
  personId: string
  level: Exclude<CardLevelId, 'L1'>
  isOwnerCard: boolean
  name?: string
}

export interface CardSlotRecord {
  cardId: string
  personId: string
  day: string
  slotTime: string // HH:MM in 19:00-22:30
  completedAt?: number
}

export interface CardLogBundle {
  cardActivity: ActivityEvent[]
  scrapeRuns: Array<{ at: number; outcome: string; items?: number; reason?: string }>
  appLogs: Array<{ t: number; level: string; detail: string }>
  traces: Array<{ t: number; name: string; ok: boolean; ms?: number }>
  laptopLogs?: Array<{ t: number; detail: string }>
}

export interface CardEveningDeps {
  dir: string
  mirror: Pick<MirrorService, 'appendCardImprovements' | 'improvements'>
  cards: () => EveningCardTarget[]
  readLogs: (card: EveningCardTarget, day: string) => CardLogBundle
  approvals?: Pick<ApprovalQueue, 'propose'> | null
  desk?: Pick<DeskStore, 'add'> | null
  mempalace?: Pick<MemPalaceBridge, 'remember'> | null
  ask?: (prompt: string) => Promise<string>
  rng?: () => number
  now?: () => number
}

export interface CardEveningResult {
  cardId: string
  personId: string
  day: string
  slotTime: string
  includedLaptopLogs: boolean
  proposalsAdded: number
  approvalsProposed: number
  deskPushed: number
  mempalaceSaved: boolean
  summary: string
}

const SLOT_START_MIN = 19 * 60 // 19:00
const SLOT_END_MIN = 22 * 60 + 30 // 22:30

/** Formats minutes-since-midnight into `HH:MM`. */
export function formatSlotTime(totalMin: number): string {
  const clamped = Math.max(SLOT_START_MIN, Math.min(SLOT_END_MIN, Math.floor(totalMin)))
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Picks a randomized evening slot between `19:00` and `22:30` local time. */
export function randomEveningSlot(rng: () => number = Math.random): string {
  const span = SLOT_END_MIN - SLOT_START_MIN + 1
  return formatSlotTime(SLOT_START_MIN + Math.floor(rng() * span))
}

const hhmmOf = (ts: number): string => {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export class CardEveningResearch {
  private readonly now: () => number
  private readonly rng: () => number
  private readonly slotsFile: string
  private running = false

  constructor(private readonly deps: CardEveningDeps) {
    this.now = deps.now ?? Date.now
    this.rng = deps.rng ?? Math.random
    this.slotsFile = join(deps.dir, 'card-evening-slots.json')
  }

  private loadSlots(): Record<string, CardSlotRecord> {
    try {
      if (!existsSync(this.slotsFile)) return {}
      const raw = JSON.parse(readFileSync(this.slotsFile, 'utf8')) as Record<string, CardSlotRecord>
      return raw && typeof raw === 'object' ? raw : {}
    } catch {
      return {}
    }
  }

  private saveSlots(slots: Record<string, CardSlotRecord>): void {
    mkdirSync(this.deps.dir, { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.slotsFile, JSON.stringify(slots, null, 1), { mode: 0o600 })
  }

  private slotKey(cardId: string, day: string): string {
    return `${cardId}::${day}`
  }

  /** Gets or creates a persisted randomized `19:00–22:30` slot for `(cardId, day)`. */
  getOrCreateSlot(card: EveningCardTarget, day: string): CardSlotRecord {
    const slots = this.loadSlots()
    const key = this.slotKey(card.cardId, day)
    if (slots[key]) return slots[key]!
    const rec: CardSlotRecord = {
      cardId: card.cardId,
      personId: card.personId,
      day,
      slotTime: randomEveningSlot(this.rng)
    }
    slots[key] = rec
    this.saveSlots(slots)
    return rec
  }

  private markCompleted(cardId: string, day: string, at: number): void {
    const slots = this.loadSlots()
    const key = this.slotKey(cardId, day)
    if (!slots[key]) return
    slots[key] = { ...slots[key]!, completedAt: at }
    this.saveSlots(slots)
  }

  /** Runs evening log research for one L11/L12 card, enforcing owner-only laptop log isolation. */
  async runCard(card: EveningCardTarget, day: string): Promise<CardEveningResult> {
    if ((card.level as CardLevelId) === 'L1') {
      throw new Error(`Card evening research only runs for L2–L12 cards (got ${card.level}).`)
    }
    const ts = this.now()
    const slot = this.getOrCreateSlot(card, day)
    const rawLogs = this.deps.readLogs(card, day)
    const laptopLogs = card.isOwnerCard ? (rawLogs.laptopLogs ?? []) : []

    const digest = buildDigest(day, rawLogs.cardActivity, [], ts)
    const findings = findingsOf(digest)
    const ruleAdvice = rulesImprove(findings)

    const failedScrapes = rawLogs.scrapeRuns.filter((r) => r.outcome === 'error' || r.outcome === 'blocked').length
    const appErrors = rawLogs.appLogs.filter((l) => /err|fail|warn/i.test(l.level)).length
    const failedTraces = rawLogs.traces.filter((t) => !t.ok).length

    const extraAdvice: Array<{ text: string; why: string; who: Improvement['who'] }> = []
    if (failedScrapes > 0) {
      extraAdvice.push({
        text: `Review ${failedScrapes} failed scrape run(s) on ${card.cardId}`,
        why: `${failedScrapes} scrapeRuns ended in error/blocked on ${day}`,
        who: 'agent'
      })
    }
    if (appErrors > 0 || failedTraces > 0) {
      extraAdvice.push({
        text: `Investigate ${appErrors} app log error(s) and ${failedTraces} failed trace(s) on ${card.cardId}`,
        why: `Detected ${appErrors} appLogs errors and ${failedTraces} failed traces on ${day}`,
        who: 'code'
      })
    }
    if (card.isOwnerCard && laptopLogs.length > 0) {
      extraAdvice.push({
        text: `Correlate ${laptopLogs.length} owner laptop log event(s) with card ${card.cardId}`,
        why: `Owner card evening digest observed ${laptopLogs.length} laptop log entries`,
        who: 'owner'
      })
    }

    let summary = `Card ${card.cardId} (${card.level}) on ${day}: ${digest.events} activity events, ${rawLogs.scrapeRuns.length} scrape runs, ${appErrors} app errors, ${failedTraces} failed traces.`
    let advice = [...ruleAdvice, ...extraAdvice]

    if (this.deps.ask) {
      try {
        const prompt = `Evening log research for ${card.level} card ${card.cardId} on ${day}.\nDigest: ${JSON.stringify({ events: digest.events, errors: digest.errors, failedScrapes, appErrors, failedTraces, laptopCount: laptopLogs.length })}\nReply JSON: {"summary":"...","improvements":[{"text":"...","why":"...","who":"owner|agent|code"}]}`
        const parsed = parseAgentReply(await this.deps.ask(prompt))
        if (parsed) {
          if (parsed.summary) summary = parsed.summary
          if (parsed.improvements.length) advice = [...advice, ...parsed.improvements]
        }
      } catch {
        // Keep rule-based digest & proposals
      }
    }

    const added = this.deps.mirror.appendCardImprovements(card.personId, advice, day, `mirror-card:${card.cardId}`)

    let approvalsProposed = 0
    const tooManyFailures = failedScrapes + failedTraces >= 5
    const riskyAdvice = added.filter((imp) => imp.who === 'code' || tooManyFailures)
    if (this.deps.approvals && riskyAdvice.length) {
      const ctx: ToolContext = {
        personId: card.personId,
        caller: `mirror-evening:${card.cardId}`,
        card: { id: card.cardId, level: card.level, path: [{ level: card.level, id: card.cardId, name: card.name ?? card.cardId }] }
      }
      for (const imp of riskyAdvice.slice(0, 2)) {
        try {
          this.deps.approvals.propose(
            'mirror_evening_improvement',
            imp.text.slice(0, 120),
            { cardId: card.cardId, day, improvementId: imp.id, why: imp.why, who: imp.who },
            ctx
          )
          approvalsProposed++
        } catch {
          break
        }
      }
    }

    let deskPushed = 0
    if (this.deps.desk && (added.length || digest.events > 0)) {
      const r = this.deps.desk.add(
        card.personId,
        {
          kind: failedScrapes > 0 || failedTraces > 0 ? 'important' : 'news',
          title: `Evening lesson (${card.cardId} · ${day})`,
          summary: `${summary} Proposals: ${added.map((a) => a.text).join('; ') || 'none'}`.slice(0, 1100),
          url: `cosmic://mirror/${card.personId}/${card.cardId}/${day}`,
          source: `mirror:${card.cardId}`,
          reason: `Per-card evening research (${slot.slotTime})`,
          score: failedScrapes > 0 || failedTraces > 0 ? 75 : 55
        },
        'mirror-evening'
      )
      if (r.ok) deskPushed++
    }

    let mempalaceSaved = false
    if (this.deps.mempalace) {
      try {
        const wing = deriveWing({ personId: card.personId, card: { id: card.cardId, level: card.level, path: [] } })
        await this.deps.mempalace.remember({
          wing,
          room: 'evening-lessons',
          content: `[DATA_NOTE] ${summary}\nImprovements: ${added.map((a) => a.text).join(' | ') || 'none'}`,
          tags: ['mirror', 'evening-research', card.level, card.isOwnerCard ? 'owner-card' : 'scoped-card']
        })
        mempalaceSaved = true
      } catch {
        mempalaceSaved = false
      }
    }

    try { await syncEveningResearchToCard({ cardId: card.cardId, day, summary, failedScrapes, failedTraces, proposalsCount: added.length }) } catch { /* non-fatal */ }

    this.markCompleted(card.cardId, day, ts)
    return {
      cardId: card.cardId,
      personId: card.personId,
      day,
      slotTime: slot.slotTime,
      includedLaptopLogs: card.isOwnerCard && laptopLogs.length > 0,
      proposalsAdded: added.length,
      approvalsProposed,
      deskPushed,
      mempalaceSaved,
      summary
    }
  }

  /** Checks all L11/L12 cards for due randomized evening slots or wake catch-up from yesterday. */
  async tick(): Promise<CardEveningResult[]> {
    if (this.running) return []
    this.running = true
    try {
      const ts = this.now()
      const today = localDay(ts)
      const yesterday = localDay(ts - 86_400_000)
      const curHHMM = hhmmOf(ts)
      const results: CardEveningResult[] = []

      for (const card of this.deps.cards()) {
        const todaySlot = this.getOrCreateSlot(card, today)
        const yesterdaySlot = this.loadSlots()[this.slotKey(card.cardId, yesterday)]

        // Wake catch-up: if yesterday had a scheduled slot that never completed, run it first
        if (yesterdaySlot && !yesterdaySlot.completedAt) results.push(await this.runCard(card, yesterday))
        if (!todaySlot.completedAt && curHHMM >= todaySlot.slotTime) results.push(await this.runCard(card, today))
      }
      return results
    } finally { this.running = false }
  }
}
