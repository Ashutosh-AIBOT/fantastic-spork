import type React from 'react'
import { STATUS_LABEL, STATUS_TONE, MOOD_LABEL, MOOD_TONE, age, compactAge, shortDate, duration } from './format'
import { CountUp, Ring } from './widgets'
import type { DashboardData } from './use-dashboard-data'

export function KpiTiles({ d }: { d: DashboardData }): React.ReactElement {
  const { summary, hasInsight, metrics, progressValue, progressLabel, waiting, response, lastContact, mood, moodKnown } = d
  return (
        <section className="dash-kpis" aria-label="Key numbers">
          <div className="dash-tile">
            <div className="dash-tile-head">
              <span>Progress</span>
            </div>
            <div className="dash-tile-row">
              <Ring value={progressValue} />
              <div>
                <p className={`dash-kpi-value${progressValue === null ? ' is-soft' : ''}`}>
                  {progressValue === null ? '—' : `${progressValue}%`}
                </p>
                <p className="dash-muted">{progressLabel}</p>
              </div>
            </div>
          </div>
    
          <div className="dash-tile">
            <div className="dash-tile-head">
              <span>Status</span>
            </div>
            {summary.status ? (
              <>
                <p className={`dash-chip is-${STATUS_TONE[summary.status]}`}>
                  {STATUS_LABEL[summary.status]}
                </p>
                <p className="dash-muted">
                  {metrics?.statusSince
                    ? `since ${shortDate(metrics.statusSince)}`
                    : 'no change logged'}
                </p>
              </>
            ) : (
              <>
                <p className="dash-kpi-value is-soft">—</p>
                <p className="dash-muted">Not analysed yet</p>
              </>
            )}
          </div>
    
          <div className={`dash-tile${summary.needsReply ? ' is-attention' : ''}`}>
            <div className="dash-tile-head">
              <span>Waiting on you</span>
            </div>
            {!hasInsight || !waiting ? (
              <>
                <p className="dash-kpi-value is-soft">—</p>
                <p className="dash-muted">
                  {hasInsight ? 'Not enough info' : 'Not analysed yet'}
                </p>
              </>
            ) : (
              <>
                <p className="dash-kpi-value">
                  <CountUp value={waiting?.count ?? 0} />
                </p>
                <p className="dash-muted">
                  {waiting?.oldestIso
                    ? `Oldest: ${compactAge(waiting.oldestIso)}`
                    : 'Age unknown'}
                </p>
                {waiting && waiting.blockers + waiting.risks > 0 ? (
                  <p className="dash-muted">
                    {[
                      waiting.blockers
                        ? `${waiting.blockers} blocker${waiting.blockers === 1 ? '' : 's'}`
                        : '',
                      waiting.risks
                        ? `${waiting.risks} risk${waiting.risks === 1 ? '' : 's'}`
                        : ''
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                ) : null}
              </>
            )}
          </div>
    
          <div className="dash-tile">
            <div className="dash-tile-head">
              <span>Client mood</span>
            </div>
            {moodKnown ? (
              <>
                <p className={`dash-chip is-${MOOD_TONE[mood.mood]}`}>{MOOD_LABEL[mood.mood]}</p>
                <p className="dash-muted dash-clip">{mood.moodReason}</p>
              </>
            ) : (
              <>
                <p className="dash-kpi-value is-soft">—</p>
                <p className="dash-muted">Not enough signals</p>
              </>
            )}
          </div>
    
          <div className={`dash-tile${waiting && waiting.count > 0 ? ' is-attention' : ''}`}>
            <div className="dash-tile-head">
              <span>Our response time</span>
            </div>
            {waiting && waiting.count > 0 ? (
              <>
                <p className="dash-kpi-value dash-sla-live">
                  {waiting.oldestIso ? compactAge(waiting.oldestIso) : 'Active'}
                </p>
                <p className="dash-muted">
                  <span className="dash-sla-pill">Target &lt; 30m</span> · Awaiting reply
                </p>
              </>
            ) : (
              <>
                <p className={`dash-kpi-value${response?.medianSeconds == null ? ' is-soft' : ''}`}>
                  {duration(response?.medianSeconds ?? null)}
                </p>
                <p className="dash-muted">
                  {response && response.medianSeconds !== null
                    ? `median · ${response.pairs} replies / ${response.windowDays}d`
                    : 'Needs 3+ replies to measure'}
                </p>
              </>
            )}
          </div>
    
          <div className="dash-tile">
            <div className="dash-tile-head">
              <span>Last client contact</span>
            </div>
            <p className={`dash-kpi-value${lastContact ? '' : ' is-soft'}`}>
              {lastContact ? age(lastContact) : '—'}
            </p>
            <p className="dash-muted">
              {lastContact ? shortDate(lastContact) : 'No message yet'}
            </p>
          </div>
        </section>
  )
}
