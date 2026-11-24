import React from 'react'
import { keyOf } from '../../../../../shared/person-pages'
import { card, ghost, label } from './ui'

export interface StageOneRunwayCardProps {
  values: Record<string, string>
  currentIncome: number
  onEdit: () => void
}

/** Stage 1 Family Safety Runway ($5,000/mo baseline & emergency runway gauge). */
export function StageOneRunwayCard({
  values,
  currentIncome,
  onEdit
}: StageOneRunwayCardProps): React.JSX.Element {
  const targetMonthly = Number(values['stage:1:target_monthly_amount']) || 5000
  const runwayMonths = Number(values['stage:1:runway_months_saved']) || 6
  const status = values[keyOf('stage', 'Status', 1)] || 'In progress'
  const pct = Math.min(100, Math.round((currentIncome / targetMonthly) * 100))
  const gap = Math.max(0, targetMonthly - currentIncome)
  const fortressFund = targetMonthly * runwayMonths

  return (
    <section
      style={{
        ...card,
        borderColor: 'rgba(234,179,8,.35)',
        background: 'linear-gradient(180deg, rgba(234,179,8,.08), rgba(20,22,28,.8))',
        gap: 12
      }}
      data-testid="stage1-runway-card"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 16 }}>🛡️</span>
          <span style={{ ...label, color: '#facc15', fontWeight: 700, letterSpacing: '.18em' }}>
            Stage 1: Family Safety Runway
          </span>
        </div>
        <button
          type="button"
          onClick={onEdit}
          style={{ ...ghost, borderColor: 'rgba(234,179,8,.4)', color: '#fef08a', fontSize: 11 }}
        >
          ⚙️ Edit Target
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div>
          <span style={{ fontSize: 28, fontWeight: 800, color: '#34d399', fontVariantNumeric: 'tabular-nums' }}>
            ${currentIncome.toLocaleString('en')}
          </span>
          <span style={{ color: '#9ca3af', fontSize: 14 }}> / ${targetMonthly.toLocaleString('en')} mo</span>
        </div>
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            padding: '3px 8px',
            borderRadius: 6,
            background: pct >= 100 ? 'rgba(52,211,153,.2)' : 'rgba(234,179,8,.2)',
            color: pct >= 100 ? '#34d399' : '#fde047'
          }}
        >
          {pct}% Secured
        </span>
      </div>

      {/* Progress Bar */}
      <div
        style={{
          width: '100%',
          height: 8,
          borderRadius: 4,
          background: 'rgba(255,255,255,0.08)',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: pct >= 100 ? '#34d399' : 'linear-gradient(90deg, #ca8a04, #facc15)',
            transition: 'width 0.4s ease'
          }}
        />
      </div>

      <div style={{ fontSize: 12, color: gap === 0 ? '#34d399' : '#f87171' }}>
        {gap === 0
          ? '✅ Baseline $5k/mo secured! Family safety runway active.'
          : `⚠️ $${gap.toLocaleString('en')} / mo gap to baseline independence.`}
      </div>

      {/* Runway Buffer Breakdown */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          marginTop: 4,
          paddingTop: 10,
          borderTop: '1px solid rgba(255,255,255,0.08)'
        }}
      >
        <div>
          <small style={{ color: '#8b8fa8', fontSize: 11 }}>Emergency Fortress</small>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#ede9fe' }}>
            ${fortressFund.toLocaleString('en')}
          </div>
          <small style={{ color: '#6b7280', fontSize: 10 }}>({runwayMonths} mo buffer)</small>
        </div>
        <div>
          <small style={{ color: '#8b8fa8', fontSize: 11 }}>Stage 1 Status</small>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#a78bfa' }}>{status}</div>
          <small style={{ color: '#6b7280', fontSize: 10 }}>Baseline autonomy</small>
        </div>
      </div>
    </section>
  )
}
