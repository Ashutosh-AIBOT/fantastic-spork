import React from 'react'
import { keyOf } from '../../../../../shared/person-pages'
import { ghost } from './ui'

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
      className="card"
      data-tint="gold"
      style={{ display: 'grid', gap: 12, minWidth: 0 }}
      data-testid="stage1-runway-card"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 16 }}>🛡️</span>
          <span className="u-label u-warn" style={{ fontWeight: 700, letterSpacing: '.18em' }}>
            Stage 1: Family Safety Runway
          </span>
        </div>
        <button
          type="button"
          onClick={onEdit}
          style={{ ...ghost, fontSize: 11 }}
        >
          ⚙️ Edit Target
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div>
          <span className="u-ok" style={{ fontSize: 28, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
            ${currentIncome.toLocaleString('en')}
          </span>
          <span className="u-muted" style={{ fontSize: 14 }}> / ${targetMonthly.toLocaleString('en')} mo</span>
        </div>
        <span className={`badge ${pct >= 100 ? 'badge-success' : 'badge-warning'}`}>
          {pct}% Secured
        </span>
      </div>

      {/* Progress Bar */}
      <div className="progress" style={{ height: 8 }}>
        <span
          className={[(pct >= 100 ? 'u-bg-ok' : 'u-bg-warn')].filter(Boolean).join(' ')} style={{ width: `${pct}%` }}
        />
      </div>

      <div className={[(gap === 0 ? 'u-ok' : 'u-bad')].filter(Boolean).join(' ')} style={{ fontSize: 12 }}>
        {gap === 0
          ? '✅ Baseline $5k/mo secured! Family safety runway active.'
          : `⚠️ $${gap.toLocaleString('en')} / mo gap to baseline independence.`}
      </div>

      {/* Runway Buffer Breakdown */}
      <div
        className="u-bt" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4, paddingTop: 10 }}
      >
        <div>
          <small className="u-muted" style={{ fontSize: 11 }}>Emergency Fortress</small>
          <div className="u-text" style={{ fontSize: 14, fontWeight: 700 }}>
            ${fortressFund.toLocaleString('en')}
          </div>
          <small className="u-muted" style={{ fontSize: 10 }}>({runwayMonths} mo buffer)</small>
        </div>
        <div>
          <small className="u-muted" style={{ fontSize: 11 }}>Stage 1 Status</small>
          <div className="u-accent" style={{ fontSize: 14, fontWeight: 700 }}>{status}</div>
          <small className="u-muted" style={{ fontSize: 10 }}>Baseline autonomy</small>
        </div>
      </div>
    </section>
  )
}
