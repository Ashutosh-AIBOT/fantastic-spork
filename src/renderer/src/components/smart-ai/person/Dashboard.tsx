import React, { useState } from 'react'
import type { PersonEntry } from '../../../../../shared/contracts/ipc'
import { STAGES, goalOf } from '../../../../../shared/person-home'
import { MORE_WAYS, WAYS, keyOf } from '../../../../../shared/person-pages'
import { card, day, muted, primary } from './ui'
import { StageOneRunwayCard } from './StageOneRunwayCard'
import { RunwayTargetModal } from './RunwayTargetModal'
import { GoalAndStagesSection } from './GoalAndStagesSection'

const num = (s: string | undefined): number => {
  const n = Number((s ?? '').replace(/,/g, ''))
  return Number.isFinite(n) ? n : 0
}

const Stat = ({ name, value, hint }: { name: string; value: React.ReactNode; hint?: string }): React.JSX.Element => (
  <div style={{ ...card, padding: '16px 18px', gap: 4 }}>
    <b style={{ fontSize: 26, fontVariantNumeric: 'tabular-nums', color: 'var(--text)' }}>{value}</b>
    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{name}</span>
    {hint ? <small style={{ color: muted }}>{hint}</small> : null}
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
  const goal = goalOf(personId)
  const stages = Array.from({ length: STAGES }, (_, i) => ({
    n: i + 1,
    t: values[keyOf('stage', 'Target', i + 1)],
    s: values[keyOf('stage', 'Status', i + 1)] || 'Not started'
  }))

  return (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.7fr) minmax(320px, 1fr)',
          gap: 20,
          alignItems: 'start'
        }}
        data-testid="command-center-grid"
      >
        {/* Left Column: Mission, Stages, Numbers, Ways to Earn (~63%) */}
        <div style={{ display: 'grid', gap: 18, minWidth: 0 }}>
          <GoalAndStagesSection goal={goal} stages={stages} onSetStages={() => go('targets')} />

          {/* Metrics Bento Row */}
          <div
            style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}
            data-testid="dash-stats"
          >
            <Stat name="Monthly income" value={`$${income.toLocaleString('en')}`} />
            <Stat name="Ways earning" value={earning} hint={`${trying} trying`} />
            <Stat name="Check-in streak" value={`${streak} d`} hint={`${checks.length} in all`} />
            <Stat name="Tries" value={tries.length} hint={`${tries.filter((e) => e.data.result === 'Failed').length} failed`} />
            <Stat name="Open targets" value={open.length} />
          </div>

          {/* Ways to Earn Bento Grid */}
          <section style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Ways to earn</h3>
              <small style={{ color: 'var(--success)', fontWeight: 600 }}>${income.toLocaleString('en')} / mo recorded</small>
            </div>
            <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
              {rows.slice(0, WAYS.length).map((r) => (
                <button
                  key={r.title}
                  type="button"
                  onClick={() => go(r.id)}
                  style={{
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-2)',
                    color: 'var(--text)',
                    cursor: 'pointer'
                  }}
                >
                  <div>
                    {r.icon} <b>{r.title}</b>
                  </div>
                  <small style={{ color: r.status === 'Earning' ? 'var(--success)' : 'var(--text-muted)' }}>
                    {r.status || 'Not provided yet'}
                    {r.income ? ` · $${r.income.toLocaleString('en')} / mo` : ''}
                  </small>
                </button>
              ))}
              <button
                type="button"
                onClick={() => go('more')}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: '1px dashed var(--border-strong)',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer'
                }}
              >
                ✨ <b>{MORE_WAYS.length} more ways</b>
                <br />
                <small style={{ color: muted }}>
                  {rows.slice(WAYS.length).filter((r) => r.status).length} with a status
                </small>
              </button>
            </div>
          </section>

          {/* Latest Tries and Failures */}
          <section style={card}>
            <h3 style={{ margin: 0, fontSize: 17 }}>Latest tries and failures</h3>
            {tries.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)', fontStyle: 'italic' }}>Nothing tried yet.</p>
            ) : (
              [...tries]
                .reverse()
                .slice(0, 3)
                .map((e) => (
                  <div key={e.id}>
                    <b>{String(e.data.what ?? '')}</b> <span style={{ color: muted }}>· {String(e.data.result ?? '')}</span>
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
        <div style={{ display: 'grid', gap: 18, minWidth: 0, position: 'sticky', top: 0 }}>
          <StageOneRunwayCard
            values={values}
            currentIncome={income}
            onEdit={() => setModalOpen(true)}
          />

          {/* Today & Next Check-in */}
          <section style={card} data-testid="dash-today">
            <h3 style={{ margin: 0, fontSize: 17 }}>Today and next</h3>
            {last ? (
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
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
              <p style={{ margin: 0, color: 'var(--text-muted)', fontStyle: 'italic', fontSize: 13 }}>No check-in yet.</p>
            )}
            {open.slice(-3).map((e) => (
              <div key={e.id} style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                🎯 {String(e.data.text ?? '')}
              </div>
            ))}
            <div>
              <button type="button" onClick={() => go('checkin')} style={primary}>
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
