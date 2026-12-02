import React, { useEffect, useState } from 'react'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import type { DayExecutionResult, DayGoalNode } from '../../../../../shared/my-goals'
import { MORE_WAYS, WAYS, keyOf } from '../../../../../shared/person-pages'
import { StageOneRunwayCard } from './StageOneRunwayCard'
import { RunwayTargetModal } from './RunwayTargetModal'
import { RESULT_STATUS_META } from './MyGoalsWidgets'
const day = (iso: string): string => new Date(iso).toLocaleDateString('en-CA')

const num = (s: string | undefined): number => {
  const n = Number((s ?? '').replace(/,/g, ''))
  return Number.isFinite(n) ? n : 0
}

const Stat = ({ name, value, hint }: { name: string; value: React.ReactNode; hint?: string }): React.JSX.Element => (
  <div className="u-card s-11a7a23a">
    <b className="u-text s-d9b30d30">{value}</b>
    <span className="u-sec s-a5418807">{name}</span>
    {hint ? <small className="u-muted">{hint}</small> : null}
  </div>
)

/** The important things in short: two-column command center with the goal, stage 1 runway, ways to earn, and daily actions. */
export function Dashboard({
  personId,
  values,
  entries,
  go
}: {
  personId: string
  values: Record<string, string>
  entries: PersonEntry[]
  go: (page: string) => void
}): React.JSX.Element {
  const [modalOpen, setModalOpen] = useState(false)
  const [todayGoal, setTodayGoal] = useState<{ day: DayGoalNode | null; result?: DayExecutionResult; yearTarget: string }>({ day: null, yearTarget: '' })

  useEffect(() => {
    let active = true
    const todayKey = new Date().toLocaleDateString('en-CA')
    void window.api?.people?.getMyGoals?.(personId)?.then((res) => {
      if (!active || !res?.ok) return
      const cur = res.value.versions.find((v) => v.version === res.value.currentVersion) ?? res.value.versions.at(-1)
      const found = cur?.plan.months.flatMap((m) => m.weeks.flatMap((w) => w.days)).find((x) => x.date === todayKey) ?? null
      setTodayGoal({ day: found, result: res.value.resultsByDate[todayKey], yearTarget: cur?.plan.yearTarget ?? '' })
    })
    return () => { active = false }
  }, [personId])
  const rows = [
    ...WAYS.map((w) => ({
      id: w.id,
      title: w.title,
      icon: w.icon,
      status: values[keyOf(w.id, 'Status')] ?? '',
      income: num(values[keyOf(w.id, 'Monthly income')])
    })),
    ...MORE_WAYS.map((w) => ({
      id: 'more',
      title: w,
      icon: '✨',
      status: values[keyOf('more', `${w} status`)] ?? '',
      income: num(values[keyOf('more', `${w} income`)])
    }))
  ]
  const earning = rows.filter((r) => r.status === 'Earning').length
  const trying = rows.filter((r) => r.status === 'Trying').length
  const income = rows.reduce((a, r) => a + r.income, 0)
  const of = (k: PersonEntry['kind']): PersonEntry[] => entries.filter((e) => e.kind === k)
  const checks = of('checkin')
  const last = checks[checks.length - 1]
  const days = new Set(checks.map((e) => day(e.at)))
  let streak = 0
  const d = new Date()
  if (!days.has(day(d.toISOString()))) d.setDate(d.getDate() - 1)
  for (; days.has(day(d.toISOString())); d.setDate(d.getDate() - 1)) streak++
  const tries = of('try')
  const open = of('target').filter((e) => e.data.done !== true)

  return (
    <>
      <div
        className="s-a0442a3c"
        data-testid="command-center-grid"
      >
        {/* Left Column: Today's Execution Snapshot, Numbers, Ways to Earn (~63%) */}
        <div className="s-593d63b5">
          <section className="u-card" data-testid="dash-today-focus">
            <div className="s-f120801a">
              <h3 className="s-a270944d">Today&apos;s Execution Focus</h3>
              <button type="button" onClick={() => go('my-goals')} className="btn btn-primary btn-sm" data-testid="dash-open-my-goals">
                Open MyGoals →
              </button>
            </div>
            {todayGoal.day ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <b className="u-text" style={{ fontSize: 13.5 }}>{todayGoal.day.title}</b>
                  <span className="mg-badge" style={{ color: RESULT_STATUS_META[todayGoal.result?.status ?? 'pending'].color, background: RESULT_STATUS_META[todayGoal.result?.status ?? 'pending'].bg }}>
                    {RESULT_STATUS_META[todayGoal.result?.status ?? 'pending'].label}
                    {typeof todayGoal.result?.score === 'number' ? ` · ${todayGoal.result.score}/100` : ''}
                  </span>
                </div>
                {todayGoal.day.objective ? <p className="u-muted" style={{ margin: 0, fontSize: 12.5 }}>{todayGoal.day.objective}</p> : null}
                <small className="u-muted">
                  {todayGoal.day.points.filter((p) => p.done).length}/{todayGoal.day.points.length} planned points done
                  {typeof todayGoal.result?.hoursSpent === 'number' ? ` · ${todayGoal.result.hoursSpent}h logged` : ''}
                </small>
              </div>
            ) : (
              <p className="u-muted" style={{ margin: '6px 0 0', fontSize: 13 }}>
                Goals, 12-month roadmap, weekly/daily plans, version history, and daily results live in <strong>MyGoals</strong>.
              </p>
            )}
          </section>

          {/* Metrics Bento Row */}
          <div
            className="s-7e0703c6"
            data-testid="dash-stats"
          >
            <Stat name="Monthly income" value={`$${income.toLocaleString('en')}`} />
            <Stat name="Ways earning" value={earning} hint={`${trying} trying`} />
            <Stat name="Check-in streak" value={`${streak} d`} hint={`${checks.length} in all`} />
            <Stat name="Tries" value={tries.length} hint={`${tries.filter((e) => e.data.result === 'Failed').length} failed`} />
            <Stat name="Open targets" value={open.length} />
          </div>

          {/* Ways to Earn Bento Grid */}
          <section className="u-card">
            <div className="s-f120801a">
              <h3 className="s-a270944d">Ways to earn</h3>
              <small className="u-ok s-21a1be8a">${income.toLocaleString('en')} / mo recorded</small>
            </div>
            <div className="s-279d17bb">
              {rows.slice(0, WAYS.length).map((r) => (
                <button
                  key={r.title}
                  type="button"
                  onClick={() => go(r.id)}
                  className="u-bd u-s2 u-text s-b2981861"
                >
                  <div>
                    {r.icon} <b>{r.title}</b>
                  </div>
                  <small className={[(r.status === 'Earning' ? 'u-ok' : 'u-muted')].filter(Boolean).join(' ')}>
                    {r.status || 'Not provided yet'}
                    {r.income ? ` · $${r.income.toLocaleString('en')} / mo` : ''}
                  </small>
                </button>
              ))}
              <button
                type="button"
                onClick={() => go('more')}
                className="u-bd-dashed u-clear u-sec s-b2981861"
              >
                ✨ <b>{MORE_WAYS.length} more ways</b>
                <br />
                <small className="u-muted">
                  {rows.slice(WAYS.length).filter((r) => r.status).length} with a status
                </small>
              </button>
            </div>
          </section>

          {/* Latest Tries and Failures */}
          <section className="u-card">
            <h3 className="s-a270944d">Latest tries and failures</h3>
            {tries.length === 0 ? (
              <p className="u-muted s-f334e660">Nothing tried yet.</p>
            ) : (
              [...tries]
                .reverse()
                .slice(0, 3)
                .map((e) => (
                  <div key={e.id}>
                    <b>{String(e.data.what ?? '')}</b> <span className="u-muted">· {String(e.data.result ?? '')}</span>
                  </div>
                ))
            )}
            <div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => go('tries')}
              >
                Open tries and failures
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Stage 1 Family Runway & Today Check-in Hub (~37%) */}
        <div className="s-73244e5e">
          <StageOneRunwayCard
            values={values}
            currentIncome={income}
            onEdit={() => setModalOpen(true)}
          />

          {/* Today & Next Check-in */}
          <section className="u-card" data-testid="dash-today">
            <h3 className="s-a270944d">Today and next</h3>
            {last ? (
              <p className="s-5d79d2f8">
                Last check-in {new Date(last.at).toLocaleDateString('en', { dateStyle: 'medium' })}: feeling{' '}
                {String(last.data.feeling ?? '—')}, {String(last.data.hours ?? 0)} hours
                {last.data.tomorrow ? (
                  <>
                    <br />
                    <b>Plan:</b> {String(last.data.tomorrow)}
                  </>
                ) : null}
              </p>
            ) : (
              <p className="u-muted s-9ec2b4c4">No check-in yet.</p>
            )}
            {open.slice(-3).map((e) => (
              <div key={e.id} className="u-sec s-a5418807">
                🎯 {String(e.data.text ?? '')}
              </div>
            ))}
            <div>
              <button type="button" onClick={() => go('checkin')} className="u-primary">
                Check in for today
              </button>
            </div>
          </section>
        </div>
      </div>

      {modalOpen && (
        <RunwayTargetModal
          personId={personId}
          currentDesc={values[keyOf('stage', 'Target', 1)] || ''}
          currentStatus={values[keyOf('stage', 'Status', 1)] || ''}
          currentAmount={Number(values['stage:1:target_monthly_amount']) || 5000}
          currentMonths={Number(values['stage:1:runway_months_saved']) || 6}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  )
}
