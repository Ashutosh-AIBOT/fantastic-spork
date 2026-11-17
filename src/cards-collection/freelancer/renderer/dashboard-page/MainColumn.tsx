import type React from 'react'
import { shortDate, COURT_LABEL, COURT_RULE } from './format'
import { MoodSpark } from './widgets'
import { AgentCockpitCard } from '../AgentCockpitCard'

import type { DashboardData } from './use-dashboard-data'
import { ActivityFeed } from './ActivityFeed'

export function MainColumn({ d }: { d: DashboardData }): React.ReactElement {
  const { project, onOpenControl, centre, hasInsight, showAgentControl, time, trend, maxDay, daily, hasDaily, totals14d, ballInCourt, showPace, showMood } = d
  return (
        <div className="dash-main">
          <section className="dash-hero" aria-label="Situation">
            <div className="dash-hero-top">
              <p className="dash-hero-eyebrow">Where it stands</p>
              {ballInCourt ? (
                <span
                  className={`dash-court is-${ballInCourt}`}
                  title={COURT_RULE[ballInCourt]}
                  data-testid="dash-court"
                >
                  {COURT_LABEL[ballInCourt]}
                </span>
              ) : null}
            </div>
            <p className={`dash-hero-line${centre.situationLine ? '' : ' is-soft'}`}>
              {centre.situationLine ||
                (hasInsight ? 'No situation line yet.' : 'Not analysed yet.')}
            </p>
            {centre.recentLine ? (
              <p className="dash-hero-changed">
                <span>Just changed</span> {centre.recentLine}
              </p>
            ) : null}
            {centre.nextStep ? (
              <p className="dash-next">
                <span>Next step</span> {centre.nextStep}
              </p>
            ) : null}
          </section>
    
          {showAgentControl ? (
            <AgentCockpitCard
              project={project}
              nextStep={centre.nextStep}
              situationLine={centre.situationLine}
              onOpenControl={onOpenControl}
            />
          ) : null}
    
          {hasDaily ? (
            <section className="dash-panel" aria-label="Activity">
              <div className="dash-panel-head">
                <h5>Activity</h5>
                <span className="dash-muted">Last 14 days</span>
              </div>
              <div className="dash-bars" aria-hidden="true">
                {daily.map((day) => {
                  const total = day.client + day.ours
                  const height =
                    total === 0 ? 2 : Math.max(6, Math.round((total / maxDay) * 156))
                  return (
                    <div
                      key={day.date}
                      className={`dash-bar${day.isToday ? ' is-today' : ''}${total === 0 ? ' is-empty' : ''}`}
                      title={`${day.date}: ${day.client} client, ${day.ours} ours`}
                    >
                      <div style={{ height }} className="dash-bar-stack">
                        {total > 0 ? (
                          <>
                            <div
                              className="dash-bar-ours"
                              style={{ flexGrow: day.ours || 0 }}
                            />
                            <div
                              className="dash-bar-client"
                              style={{ flexGrow: day.client || 0 }}
                            />
                          </>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="dash-legend">
                <span className="dash-legend-client">Client · {totals14d.client}</span>
                <span className="dash-legend-ours">Ours · {totals14d.ours}</span>
                <span className="dash-legend-total">
                  {totals14d.client + totals14d.ours} in 14d
                </span>
              </div>
            </section>
          ) : null}
    
          {showPace || showMood ? (
            <section
              className={`dash-duo${showPace && showMood ? '' : ' is-single'}`}
              aria-label="Time, pace and mood"
            >
              {showPace ? (
                <div className="dash-panel">
                  <div className="dash-panel-head">
                    <h5>Time and pace</h5>
                    {time.daysLeft !== undefined ? (
                      <span className="dash-muted">{time.daysLeft}d left</span>
                    ) : null}
                  </div>
                  <p className="dash-pace-line">
                    <b>{time.daysUsed}</b> of <b>{time.totalDays}</b> days used
                  </p>
                  <div className="dash-track" aria-hidden="true">
                    <div
                      className={`dash-track-fill is-${time.pace}`}
                      style={{ width: `${Math.min(100, time.progressPercent ?? 0)}%` }}
                    />
                  </div>
                  <p className={`dash-pace is-${time.pace}`}>{time.paceLabel}</p>
                  <p className="dash-muted">
                    {shortDate(time.startDate)} → {shortDate(time.endDate)}
                  </p>
                </div>
              ) : null}
    
              {showMood ? (
                <div className="dash-panel">
                  <div className="dash-panel-head">
                    <h5>Mood trend</h5>
                    <span className="dash-muted">{trend.length} runs</span>
                  </div>
                  <MoodSpark points={trend} />
                  <p className="dash-muted">since {shortDate(trend[0]?.atIso)}</p>
                </div>
              ) : null}
            </section>
          ) : null}
    
          <ActivityFeed d={d} />
        </div>
  )
}
