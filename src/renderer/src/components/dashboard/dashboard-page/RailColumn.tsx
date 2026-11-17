import type React from 'react'
import { KIND_LABEL, age } from './format'
import { SourceChip } from './widgets'
import { DecisionVaultCard } from '../DecisionVaultCard'

import type { DashboardData } from './use-dashboard-data'
import { ClientAsk } from './ClientAsk'

export function RailColumn({ d }: { d: DashboardData }): React.ReactElement {
  const { insight, hasInsight, metrics, busy, showAttention, showDecisionVault, activity, waiting, newSince, newTotal, jumpToMessage, attentionRows, newSinceRows, openAttention, setupRows, setupDone } = d
  return (
        <div className="dash-rail">
          {showAttention && metrics ? (
            <section className="dash-block" aria-label="Needs your attention">
              <div className="dash-block-head">
                <h5>Needs your attention</h5>
                {waiting && waiting.count > 0 ? (
                  <span className="dash-muted">{waiting.count} open</span>
                ) : null}
              </div>
              {attentionRows.length === 0 ? (
                <p className="dash-muted">
                  {waiting && hasInsight
                    ? 'Nothing needs you right now.'
                    : hasInsight
                      ? 'Not enough info.'
                      : 'Not analysed yet.'}
                </p>
              ) : (
                <ul className="dash-list">
                  {attentionRows.map((item, index) => (
                    <li className="dash-row" key={`${item.kind}-${index}`}>
                      <span className={`dash-kind is-${item.kind}`}>
                        {KIND_LABEL[item.kind] ?? item.kind}
                      </span>
                      <span className="dash-row-text">{item.text}</span>
                      {item.source ? (
                        <SourceChip
                          source={item.source}
                          onJump={item.canJump ? () => openAttention(item) : undefined}
                        />
                      ) : null}
                      <span className="dash-row-age">{item.atIso ? age(item.atIso) : '—'}</span>
                      {item.channelId ? (
                        <button
                          type="button"
                          className="dash-link"
                          onClick={() => openAttention(item)}
                        >
                          Open
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
    
          {showDecisionVault ? (
            <DecisionVaultCard
              decisions={insight?.decisions}
              situationLine={insight?.situationLine}
              recentLine={insight?.recentLine}
              onJump={(ch) =>
                jumpToMessage({ source: 'client', channelId: ch || '', ts: '' } as any)
              }
            />
          ) : null}
    
          {newSince && newTotal > 0 ? (
            <section className="dash-block" aria-label="New since your last visit">
              <div className="dash-block-head">
                <h5>New since your last visit</h5>
              </div>
              <div className="dash-counts">
                {newSince.counts.requirements > 0 ? (
                  <span>{newSince.counts.requirements} requirements</span>
                ) : null}
                {newSince.counts.decisions > 0 ? (
                  <span>{newSince.counts.decisions} decisions</span>
                ) : null}
                {newSince.counts.commitments > 0 ? (
                  <span>{newSince.counts.commitments} commitments</span>
                ) : null}
                {newSince.counts.files > 0 ? <span>{newSince.counts.files} files</span> : null}
                {newSince.counts.questions > 0 ? (
                  <span>{newSince.counts.questions} questions</span>
                ) : null}
                {newSince.counts.statusChanges > 0 ? (
                  <span>{newSince.counts.statusChanges} status changes</span>
                ) : null}
              </div>
              <ul className="dash-list">
                {newSinceRows.map((item, index) => (
                  <li className="dash-row" key={`${item.kind}-${index}`}>
                    <span className={`dash-kind is-${item.kind}`}>
                      {KIND_LABEL[item.kind] ?? item.kind}
                    </span>
                    <span className="dash-row-text">{item.text}</span>
                    {item.atIso ? (
                      <span className="dash-row-age">{age(item.atIso)}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
    
          {setupDone < setupRows.length ? (
            <section className="dash-block" aria-label="Finish project setup">
              <div className="dash-block-head">
                <h5>Finish setup</h5>
                <span className="dash-muted">
                  {setupDone} of {setupRows.length}
                </span>
              </div>
              <ul className="dash-check">
                {setupRows.map((row) => (
                  <li key={row.key} className={row.done ? 'is-done' : ''}>
                    <span className="dash-check-mark" aria-hidden="true">
                      {row.done ? '✓' : '○'}
                    </span>
                    <span className="dash-check-label">{row.label}</span>
                    {!row.done ? (
                      <button
                        type="button"
                        className="dash-link"
                        onClick={row.run}
                        disabled={row.key === 'sync' && busy}
                      >
                        {row.action}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
    
          <ClientAsk d={d} />
    
          {activity && (activity.participants.length > 0 || activity.channels.length > 0) ? (
            <section className="dash-block" aria-label="People and channels">
              <div className="dash-block-head">
                <h5>People and channels</h5>
                <span className="dash-muted">14 days</span>
              </div>
              <div className="dash-mini-cols">
                {activity.participants.length > 0 ? (
                  <div>
                    <p className="dash-mini-label">People</p>
                    <ul className="dash-mini">
                      {activity.participants.map((person) => (
                        <li key={`${person.source}-${person.userId}`}>
                          <span>{person.name}</span>
                          <span className="dash-mini-count">{person.count}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {activity.channels.length > 0 ? (
                  <div>
                    <p className="dash-mini-label">Channels</p>
                    <ul className="dash-mini">
                      {activity.channels.map((channel) => (
                        <li key={`${channel.source}-${channel.channelId}`}>
                          <span className="dash-mini-name">
                            #{channel.channelName || channel.channelId}
                          </span>
                          <span className="dash-mini-count">{channel.count}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
  )
}
