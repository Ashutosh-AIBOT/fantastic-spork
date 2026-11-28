import type React from 'react'
import { suiteIcon, suiteName, suiteShortName } from '../../../../shared/suites'
import { age, initials } from './format'
import { SourceChip } from './widgets'
import { classifyMessageIntent } from '../message-reasoning'
import type { DashboardData } from './use-dashboard-data'

const [SLACK, TEAMS, WHATSAPP] = ['slack', 'teams', 'whatsapp'] as const

export function ActivityFeed({ d }: { d: DashboardData }): React.ReactElement | null {
  const { onSelect, showActivityFeed, platformFilter, setPlatformFilter, recentMessages, platformCounts, displayMessages, jumpToMessage } = d
  return (
    showActivityFeed && recentMessages.length > 0 ? (
      <section className="dash-panel" aria-label="Latest messages">
        <div className="dash-panel-head" style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h5 style={{ margin: 0 }}>Latest messages · Multiplatform</h5>
            <span className="dash-muted">{suiteName(SLACK)}, {suiteShortName(TEAMS)} &amp; {suiteName(WHATSAPP)}</span>
          </div>
          {/* Platform Filter Pills */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '2px' }}>
            <button
              type="button"
              onClick={() => setPlatformFilter('all')}
              style={{
                background: platformFilter === 'all' ? 'var(--info)' : 'var(--border)',
                color: platformFilter === 'all' ? 'var(--text)' : 'var(--text-muted)',
                border: 'none',
                borderRadius: '12px',
                padding: '3px 10px',
                fontSize: '11.5px',
                fontWeight: platformFilter === 'all' ? 600 : 400,
                cursor: 'pointer'
              }}
            >
              All ({platformCounts.all})
            </button>
            {platformCounts.slack > 0 || (platformCounts.teams === 0 && platformCounts.whatsapp === 0) ? (
              <button
                type="button"
                onClick={() => setPlatformFilter(SLACK)}
                style={{
                  background: platformFilter === SLACK ? 'var(--accent)' : 'var(--border)',
                  color: platformFilter === SLACK ? 'var(--text)' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '3px 10px',
                  fontSize: '11.5px',
                  fontWeight: platformFilter === SLACK ? 600 : 400,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                {suiteIcon(SLACK)} {suiteName(SLACK)} ({platformCounts.slack})
              </button>
            ) : null}
            {platformCounts.teams > 0 ? (
              <button
                type="button"
                onClick={() => setPlatformFilter(TEAMS)}
                style={{
                  background: platformFilter === TEAMS ? 'var(--accent)' : 'var(--border)',
                  color: platformFilter === TEAMS ? 'var(--text)' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '3px 10px',
                  fontSize: '11.5px',
                  fontWeight: platformFilter === TEAMS ? 600 : 400,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                {suiteIcon(TEAMS)} {suiteShortName(TEAMS)} ({platformCounts.teams})
              </button>
            ) : null}
            {platformCounts.whatsapp > 0 ? (
              <button
                type="button"
                onClick={() => setPlatformFilter(WHATSAPP)}
                style={{
                  background: platformFilter === WHATSAPP ? 'var(--success)' : 'var(--border)',
                  color: platformFilter === WHATSAPP ? 'var(--text)' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '3px 10px',
                  fontSize: '11.5px',
                  fontWeight: platformFilter === WHATSAPP ? 600 : 400,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                🟢 {suiteName(WHATSAPP)} ({platformCounts.whatsapp})
              </button>
            ) : null}
          </div>
        </div>
        <ul className="dash-msgs">
          {displayMessages.map((message) => (
            <li key={`${message.source}-${message.channelId}-${message.ts}`}>
              <button
                type="button"
                className="dash-msg"
                onClick={() => jumpToMessage(message)}
                title={`Open in #${message.channelName || message.channelId}`}
              >
                <span className="dash-avatar" aria-hidden="true">
                  {initials(message.userName)}
                </span>
                <span className="dash-msg-body">
                  <span className="dash-msg-meta">
                    <span className="dash-msg-name">{message.userName}</span>
                    <span>{age(message.atIso)}</span>
                    {/* Platform Badge */}
                    {(() => {
                      const plat = message.platform ?? SLACK
                      if (plat === WHATSAPP) {
                        return (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 650,
                              padding: '1px 6px',
                              borderRadius: '4px',
                              background: 'color-mix(in srgb, var(--success) 15%, transparent)',
                              color: 'var(--success)',
                              border: '1px solid color-mix(in srgb, var(--success) 30%, transparent)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px'
                            }}
                          >
                            🟢 {suiteName(WHATSAPP)}
                          </span>
                        )
                      }
                      if (plat === TEAMS) {
                        return (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 650,
                              padding: '1px 6px',
                              borderRadius: '4px',
                              background: 'color-mix(in srgb, var(--accent) 15%, transparent)',
                              color: 'var(--accent-text)',
                              border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px'
                            }}
                          >
                            {suiteIcon(TEAMS)} {suiteShortName(TEAMS)}
                          </span>
                        )
                      }
                      return (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 650,
                            padding: '1px 6px',
                            borderRadius: '4px',
                            background: 'color-mix(in srgb, var(--warning) 15%, transparent)',
                            color: 'var(--warning)',
                            border: '1px solid color-mix(in srgb, var(--warning) 25%, transparent)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}
                        >
                          {suiteIcon(SLACK)} {suiteName(SLACK)}
                        </span>
                      )
                    })()}
      
                    <span className="dash-msg-channel">
                      #{message.channelName || message.channelId}
                    </span>
                    <SourceChip source={message.source} />
                    {(() => {
                      const intent = classifyMessageIntent(message.text)
                      return (
                        <span
                          className={`dash-intent-badge is-${intent.tone}`}
                          title={intent.label}
                        >
                          {intent.icon ? `${intent.icon} ` : ''}
                          {intent.label}
                        </span>
                      )
                    })()}
                  </span>
                  <span className="dash-msg-text">{message.text}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="dash-msg-foot">
          <button
            type="button"
            className="dash-link"
            onClick={() => onSelect('s:client')}
          >
            View all
          </button>
        </div>
      </section>
    ) : null
  )
}
