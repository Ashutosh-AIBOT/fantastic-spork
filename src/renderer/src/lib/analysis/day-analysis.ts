import type { DayStats } from '../metrics/xomni-metrics'

/**
 * Day analysis and the next day's improvement plan (tickets F2, F3). Rule based on measured numbers only: it says what the
 * numbers show and one concrete change for tomorrow, never a guess about things it did not measure.
 */
export interface DayInput { today: DayStats; yesterday?: DayStats; /** Minutes between neighbouring scheduled tasks today (from the schedules). */ gaps: number[]; tasksToday: number }
export interface DayReport { findings: string[]; improvements: string[]; score: number | null }

const ENGINE = (m: Record<string, number>): string => Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''

export function analyseDay(i: DayInput): DayReport {
  const { today: d } = i; const findings: string[] = []; const improvements: string[] = []
  if (!d.turns) findings.push('Xomni was not asked anything today.')
  else {
    const okPct = Math.round((d.ok / d.turns) * 100)
    findings.push(`${d.turns} question(s): ${okPct}% answered, ${d.failed} failed, ${d.empty} empty, ${d.avgSec} s on average.`)
    if (d.empty) { findings.push(`${d.empty} answer(s) came back empty.`); improvements.push('Empty answers: ask again in Short format, or switch agent; check that the agent may use the card tools (MCP & access).') }
    if (d.failed / d.turns > 0.2) { findings.push(`More than 1 in 5 questions failed (${d.failed}/${d.turns}).`); improvements.push(`Failures: the agent used most today was ${ENGINE(d.byEngine) || 'unknown'}; check it is running (Hermes/OpenClaw pages) before the next plan.`) }
    if (d.avgSec > 20) { findings.push(`Answers are slow (${d.avgSec} s on average).`); improvements.push('Slow answers: use Short or Steps format and keep Deep for the questions that need sources.') }
    if (i.yesterday?.turns) {
      const y = Math.round((i.yesterday.ok / i.yesterday.turns) * 100); const t = Math.round((d.ok / d.turns) * 100)
      if (t < y - 10) findings.push(`Answered rate fell from ${y}% to ${t}%.`); else if (t > y + 10) findings.push(`Answered rate rose from ${y}% to ${t}%.`)
    }
  }
  if (!i.tasksToday) { findings.push('No tasks were scheduled today.'); improvements.push('Plan tomorrow in Goals mode: say what you want to reach and add the plan to the schedule.') }
  else if (i.gaps.length) {
    const big = i.gaps.filter((g) => g > 45)
    const avg = Math.round(i.gaps.reduce((a, b) => a + b, 0) / i.gaps.length)
    findings.push(`${i.tasksToday} task(s) today; average gap between tasks ${avg} min${big.length ? `, ${big.length} gap(s) over 45 min` : ''}.`)
    if (big.length) improvements.push('Time gaps: tomorrow the planner packs tasks with 10-minute gaps; move or merge tasks that leave gaps over 45 minutes.')
  }
  if (!improvements.length) improvements.push('Nothing to fix from today\'s numbers; keep the same plan.')
  const score = d.turns ? Math.max(0, Math.min(100, Math.round((d.ok / d.turns) * 100 - (d.avgSec > 20 ? 10 : 0)))) : null
  return { findings, improvements, score }
}

/** Minutes between neighbouring HH:MM start times given each task's length (default 30). */
export function gapsOf(tasks: ReadonlyArray<{ start: string; minutes?: number }>): number[] {
  const m = (t: string): number => { const [h, mi] = t.split(':').map(Number); return (h ?? 0) * 60 + (mi ?? 0) }
  const s = [...tasks].sort((a, b) => m(a.start) - m(b.start))
  return s.slice(1).map((t, k) => Math.max(0, m(t.start) - (m(s[k]!.start) + (s[k]!.minutes ?? 30))))
}

export interface Period { label: string; planned: number; fired: number; turns: number; answered: number }
/** Week / month archive from the card's once-schedules (planned vs fired; fired = the reminder ran, not a confirmed "done") and Xomni's turns. */
export function periodSummary(label: string, from: Date, to: Date, schedules: ReadonlyArray<{ cadence: { type: string; at?: string }; lastFiredAt?: string | null }>, days: ReadonlyArray<DayStats>): Period {
  const inRange = schedules.filter((s) => s.cadence.type === 'once' && s.cadence.at && new Date(s.cadence.at) >= from && new Date(s.cadence.at) < to)
  const f = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const ds = days.filter((d) => d.day >= f(from) && d.day < f(to))
  return { label, planned: inRange.length, fired: inRange.filter((s) => s.lastFiredAt).length, turns: ds.reduce((a, d) => a + d.turns, 0), answered: ds.reduce((a, d) => a + d.ok, 0) }
}
