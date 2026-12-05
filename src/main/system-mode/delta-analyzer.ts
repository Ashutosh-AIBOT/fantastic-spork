import type { DayGoalNode, MyGoalsDocument } from '../../shared/my-goals'
import type { WorkEvent } from '../../shared/report-centre'
import {
  formatGapMinutes,
  localDateIso,
  nextJitteredRunIso,
  type CardDeltaSummary,
  type CardProgressSnapshot,
  type HourlyDeltaEntry,
  type SystemQueueTask
} from '../../shared/system-mode'
import type { StoredPersonSystemMode } from './store'

export interface DeltaInput {
  personId: string
  state: StoredPersonSystemMode
  goalsDoc: MyGoalsDocument
  workEvents: readonly WorkEvent[]
  cards: ReadonlyArray<{ cardId: string; cardLabel: string }>
  trigger: HourlyDeltaEntry['trigger']
  now?: Date
  rng?: () => number
  /** Each non-owner card's own `card-goals.json` document, when available, for real per-card growth tracking. */
  cardGoals?: Record<string, MyGoalsDocument>
}

const workKey = (e: WorkEvent): string => e.taskId || e.title

function findTodayNode(doc: MyGoalsDocument, today: string): DayGoalNode | undefined {
  const plan = doc.versions.find((v) => v.version === doc.currentVersion)?.plan ?? doc.versions.at(-1)?.plan
  if (!plan) return undefined
  for (const m of plan.months) {
    for (const w of m.weeks) {
      const match = w.days.find((d) => d.date === today)
      if (match) return match
    }
  }
  return undefined
}

function summarizeTaskResponses(tasks: readonly SystemQueueTask[], cardId: string): string[] {
  return tasks.filter((t) => t.cardId === cardId && t.status === 'done' && (t.response || t.reason)).map((t) => `${t.title}: ${t.response || t.reason}`)
}

/**
 * Computes ONLY what improved/changed since the previous analysis (`cardLastAnalyzed` / `lastAnalysisAt`).
 * Never repeats already-reported completions from earlier in the day.
 */
export function computeTwoHourlyDelta(input: DeltaInput): StoredPersonSystemMode {
  const now = input.now ?? new Date()
  const toIso = now.toISOString()
  const today = localDateIso(now)
  const fromIso = input.state.lastAnalysisAt ?? input.state.lastSeenAt ?? input.state.startedAt
  const gapMinutes = Math.max(0, Math.round((now.getTime() - Date.parse(fromIso)) / 60_000))

  const todayNode = findTodayNode(input.goalsDoc, today)
  const todayResult = input.goalsDoc.resultsByDate[today]
  const currentCompleted = (todayNode?.points ?? []).filter((p) => p.done).map((p) => p.text)
  const doneJournal = input.workEvents.filter((e) => e.status === 'done')

  const prevHomeSnap = input.state.snapshotsByCard['profile-home']
  const prevPoints = new Set(prevHomeSnap?.completedPoints ?? [])
  const prevJournal = new Set(prevHomeSnap?.journalDoneIds ?? [])

  const newPoints = currentCompleted.filter((t) => !prevPoints.has(t))
  const newJournal = doneJournal.filter((e) => !prevJournal.has(workKey(e))).map((e) => e.title)

  const homeImprovements: string[] = []
  if (newPoints.length) homeImprovements.push(`Completed ${newPoints.length} new plan task(s): ${newPoints.slice(0, 3).join('; ')}`)
  if (newJournal.length) homeImprovements.push(`Finished ${newJournal.length} journal task(s): ${newJournal.slice(0, 3).join('; ')}`)
  if (todayResult && (todayResult.status !== prevHomeSnap?.dayStatus || todayResult.score !== prevHomeSnap?.score)) {
    homeImprovements.push(`Day result updated: ${todayResult.status}${typeof todayResult.score === 'number' ? ` (${todayResult.score}/100)` : ''}`)
  }
  if (input.state.earthScan.lastScannedAt && input.state.earthScan.lastScannedAt !== prevHomeSnap?.earthScanAt) {
    homeImprovements.push(`Earthly Identity scan via Workspace: ${input.state.earthScan.summary}`)
  }

  const nextSnapshots: Record<string, CardProgressSnapshot> = {
    ...input.state.snapshotsByCard,
    'profile-home': {
      cardId: 'profile-home',
      cardLabel: 'Profile Home',
      completedPoints: currentCompleted,
      journalDoneIds: doneJournal.map(workKey),
      dayStatus: todayResult?.status,
      score: todayResult?.score,
      earthScanAt: input.state.earthScan.lastScannedAt ?? undefined
    }
  }
  const nextCardAnalyzed: Record<string, string> = { ...input.state.cardLastAnalyzed, 'profile-home': toIso }
  const cardDeltas: CardDeltaSummary[] = [
    {
      cardId: 'profile-home',
      cardLabel: 'Profile Home',
      lastAnalyzedAt: toIso,
      completedDelta: [...newPoints, ...newJournal],
      improvements: homeImprovements.length ? homeImprovements : ['No new completions in this window.']
    }
  ]

  for (const c of input.cards) {
    if (c.cardId === 'profile-home') continue
    const responses = summarizeTaskResponses(input.state.queue, c.cardId)
    const lastRun = input.state.queue.find((t) => t.cardId === c.cardId && t.lastRunAt)?.lastRunAt ?? input.state.cardLastAnalyzed[c.cardId] ?? toIso
    nextCardAnalyzed[c.cardId] = lastRun

    const cardDoc = input.cardGoals?.[c.cardId]
    const cardToday = cardDoc?.resultsByDate[today]
    const donePoints = cardToday?.actualDonePoints ?? []
    const prevCardSnap = input.state.snapshotsByCard[c.cardId]
    const prevDone = new Set(prevCardSnap?.completedPoints ?? [])
    const newDone = donePoints.filter((p) => !prevDone.has(p))
    const genNote = cardToday?.notes.find((n) => n.id === `auto-gen-${today}`)
    const prevNoteIds = new Set(prevCardSnap?.journalDoneIds ?? [])
    const newPlanAnnounced = genNote && !prevNoteIds.has(genNote.id) ? [`Today's plan: ${genNote.text}`] : []

    nextSnapshots[c.cardId] = {
      cardId: c.cardId,
      cardLabel: c.cardLabel,
      completedPoints: donePoints,
      journalDoneIds: genNote ? [genNote.id] : (prevCardSnap?.journalDoneIds ?? [])
    }

    const improvements = [
      ...newPlanAnnounced,
      ...(newDone.length ? [`Completed ${newDone.length} goal task(s): ${newDone.slice(0, 3).join('; ')}`] : []),
      ...responses
    ]
    cardDeltas.push({ cardId: c.cardId, cardLabel: c.cardLabel, lastAnalyzedAt: lastRun, completedDelta: newDone, improvements: improvements.length ? improvements : ['Active — waiting for next jittered 2h–2h30m slot.'] })
  }

  const summaryPoints = [
    ...(homeImprovements.length ? homeImprovements : ['No new task completions in this 2h–2h30m window.']),
    ...(gapMinutes >= 120 && (input.trigger === 'startup' || input.trigger === 'wake') ? [`Resumed after ${formatGapMinutes(gapMinutes)} offline gap.`] : [])
  ]

  const entry: HourlyDeltaEntry = { id: `hd_${now.getTime().toString(36)}`, date: today, fromIso, toIso, gapMinutes, trigger: input.trigger, summaryPoints, cardDeltas, createdAt: toIso }
  const existingDay = input.state.deltasByDate[today] ?? []
  return {
    ...input.state,
    lastAnalysisAt: toIso,
    nextAnalysisAt: nextJitteredRunIso(now, 120, 150, input.rng),
    cardLastAnalyzed: nextCardAnalyzed,
    snapshotsByCard: nextSnapshots,
    deltasByDate: { ...input.state.deltasByDate, [today]: [entry, ...existingDay].slice(0, 24) }
  }
}
