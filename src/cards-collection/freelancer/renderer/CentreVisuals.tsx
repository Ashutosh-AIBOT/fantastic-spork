import type React from 'react'
import type { CardCentreVisuals } from './card-view'
import type { VisualKey } from './workspace-nav'

interface CentreVisualsProps {
  visuals: CardCentreVisuals
  /** Render a single chart large; omit to render the full stacked set. */
  only?: VisualKey
}

function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  } catch {
    return iso
  }
}

export default function CentreVisuals({ visuals, only }: CentreVisualsProps): React.ReactElement {
  const { progressPercent, timeElapsed, sevenDayBars } = visuals

  const maxBarCount = Math.max(...sevenDayBars.map((b) => b.count), 1)
  const donutSize = only === 'progress' ? 180 : 120
  const strokeWidth = 8
  const radius = (donutSize - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - progressPercent / 100)

  const showProgress = !only || only === 'progress'
  const showTime = !only || only === 'time'
  const showWeek = !only || only === 'week'

  return (
    <div className={`dash-centre-visuals${only ? ' is-single' : ''}`}>
      {(showProgress || showTime) && (
        <div className="dash-at-a-glance">
          {showProgress && (
            <div className="dash-panel dash-visuals-panel dash-donut-panel">
              <div className="dash-donut-wrapper" style={{ width: donutSize, height: donutSize }}>
                <svg width={donutSize} height={donutSize} className="dash-donut-svg" role="img" aria-label={`Progress ${progressPercent}%`}>
                  <circle
                    className="dash-donut-bg"
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={radius}
                    strokeWidth={strokeWidth}
                    fill="none"
                    stroke="currentColor"
                  />
                  <circle
                    className="dash-donut-progress"
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={radius}
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    fill="none"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="dash-donut-center">
                  <span className="dash-donut-percent">{progressPercent}%</span>
                  <span className="dash-donut-label">Progress</span>
                </div>
              </div>
            </div>
          )}

          {showTime && (
            <div className="dash-panel dash-visuals-panel dash-time-panel">
              <div className="dash-visuals-panel-title">Time elapsed</div>
              {timeElapsed.hasDates ? (
                <>
                  <div className="dash-time-bars">
                    <div className="dash-time-bar-row">
                      <div className="dash-time-bar-track">
                        <div
                          className="dash-time-bar-fill dash-time-bar-work"
                          style={{ width: `${Math.min(100, timeElapsed.progressPercent ?? 0)}%` }}
                        />
                      </div>
                      <span className="dash-time-bar-label">Work done</span>
                    </div>
                    <div className="dash-time-bar-row">
                      <div className="dash-time-bar-track">
                        <div
                          className="dash-time-bar-fill dash-time-bar-time"
                          style={{
                            width: `${timeElapsed.totalDays && timeElapsed.daysUsed
                              ? Math.min(100, (timeElapsed.daysUsed / timeElapsed.totalDays) * 100)
                              : 0}%`
                          }}
                        />
                      </div>
                      <span className="dash-time-bar-label">Time used</span>
                    </div>
                  </div>
                  <div className="dash-time-meta">
                    <span className="dash-time-date">{formatDateShort(timeElapsed.startDate!)}</span>
                    <span className="dash-time-date">{formatDateShort(timeElapsed.endDate!)}</span>
                  </div>
                  <div className="dash-time-summary">
                    {timeElapsed.daysUsed} of {timeElapsed.totalDays} days used, {timeElapsed.daysLeft} days left
                  </div>
                  <div
                    className={`dash-pace-verdict${
                      timeElapsed.pace === 'behind' ? ' is-behind' : timeElapsed.pace === 'ahead' ? ' is-ahead' : ''
                    }`}
                  >
                    {timeElapsed.paceLabel}
                  </div>
                </>
              ) : (
                <div className="dash-time-no-dates">
                  <p>Dates not stated in chat</p>
                  <button type="button" className="btn btn-secondary btn-sm">
                    Add dates
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showWeek && (
        <div className="dash-visuals-row dash-visuals-row-bottom">
          <div className="dash-panel dash-visuals-panel dash-activity-panel">
            <div className="dash-visuals-panel-title">Last 7 days</div>
            <div className="dash-activity-bars" style={{ height: only === 'week' ? '160px' : '70px' }} role="img" aria-label="Messages per day for the last 7 days">
              {sevenDayBars.map((bar, i) => {
                const scale = only === 'week' ? 120 : 34
                const barHeight = `${Math.round((bar.count / Math.max(maxBarCount, 1)) * scale) + 3}px`
                return (
                  <div
                    key={i}
                    className={`dash-activity-bar${bar.isToday ? ' is-today' : ''}`}
                    style={{ '--bar-height': barHeight } as React.CSSProperties}
                    title={`${formatDateShort(bar.date)}: ${bar.count} messages`}
                  >
                    <div className="dash-activity-bar-fill" />
                    <span className="dash-activity-bar-date">
                      {bar.isToday ? 'T' : new Date(bar.date).toLocaleDateString(undefined, { weekday: 'narrow' })}
                    </span>
                    {bar.count > 0 && <span className="dash-activity-bar-count">{bar.count}</span>}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
