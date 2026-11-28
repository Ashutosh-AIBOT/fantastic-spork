import React from 'react'
import { keyOf } from '../../../../../shared/person-pages'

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
      className="card s-c53ca4af"
      data-tint="gold"
      data-testid="stage1-runway-card"
    >
      <div className="s-f120801a">
        <div className="s-9e79b66b">
          <span className="s-7da4e821">🛡️</span>
          <span className="u-label u-warn s-67bd4311">
            Stage 1: Family Safety Runway
          </span>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="u-ghost s-a1145300"
        >
          ⚙️ Edit Target
        </button>
      </div>

      <div className="s-706b7758">
        <div>
          <span className="u-ok s-beabc095">
            ${currentIncome.toLocaleString('en')}
          </span>
          <span className="u-muted s-05854e51"> / ${targetMonthly.toLocaleString('en')} mo</span>
        </div>
        <span className={`badge ${pct >= 100 ? 'badge-success' : 'badge-warning'}`}>
          {pct}% Secured
        </span>
      </div>

      {/* Progress Bar */}
      <div className="progress s-49c5d138">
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
        className="u-bt s-62b1f772"
      >
        <div>
          <small className="u-muted s-a1145300">Emergency Fortress</small>
          <div className="u-text s-ffae6290">
            ${fortressFund.toLocaleString('en')}
          </div>
          <small className="u-muted s-4355508a">({runwayMonths} mo buffer)</small>
        </div>
        <div>
          <small className="u-muted s-a1145300">Stage 1 Status</small>
          <div className="u-accent s-ffae6290">{status}</div>
          <small className="u-muted s-4355508a">Baseline autonomy</small>
        </div>
      </div>
    </section>
  )
}
