import React from 'react'
import { suiteShortName } from '../../../../shared/suites'

export interface ActionCardProps {
  card: { type: string; ok: boolean; data?: any }
  onOpenControl?: () => void
}

export function ActionCard({ card, onOpenControl }: ActionCardProps): React.ReactElement | null {
  if (card.type === 'permission_denied') {
    const lockedNames = card.data?.lockedChannels
      ? card.data.lockedChannels.map((c: any) => `#${c.name}`).join(', ')
      : `#${card.data?.channelName}`

    return (
      <div
        style={{
          marginTop: 10,
          padding: '12px 14px',
          background: 'color-mix(in srgb, var(--warning) 10%, transparent)',
          border: '1px solid color-mix(in srgb, var(--warning) 35%, transparent)',
          borderRadius: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--warning)', fontWeight: 600, fontSize: 13 }}>
          <span>⚠️</span>
          <span>Agent Write Permission Required</span>
        </div>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>
          Channel/contact <strong style={{ color: 'var(--text)' }}>{lockedNames}</strong> is not authorized for autonomous posting.
        </p>
        {onOpenControl ? (
          <button
            type="button"
            onClick={onOpenControl}
            style={{
              alignSelf: 'flex-start',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'color-mix(in srgb, var(--warning) 20%, transparent)',
              border: '1px solid color-mix(in srgb, var(--warning) 50%, transparent)',
              color: 'var(--warning)',
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <span>⚙️</span>
            <span>Grant Write Permission in Workspace Control</span>
          </button>
        ) : null}
      </div>
    )
  }

  if (card.type === 'slack_dispatch') {
    const deliveredList: Array<{ id: string; name: string; ts?: string }> =
      card.data?.delivered && Array.isArray(card.data.delivered) && card.data.delivered.length > 0
        ? card.data.delivered
        : card.data?.channelName
          ? [{ id: card.data.channelId, name: card.data.channelName, ts: card.data.ts }]
          : []
    const lockedList: Array<{ id: string; name: string }> =
      card.data?.locked && Array.isArray(card.data.locked) ? card.data.locked : []
    return (
      <div
        style={{
          marginTop: 10,
          padding: '10px 14px',
          background: 'color-mix(in srgb, var(--success) 8%, transparent)',
          border: '1px solid color-mix(in srgb, var(--success) 25%, transparent)',
          borderRadius: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--success)', fontWeight: 600, fontSize: 12 }}>
            <span>⚡</span>
            <span>{suiteShortName(card.data?.platform ?? '', suiteShortName('slack'))} Message Dispatched</span>
            <span
              style={{
                fontSize: 10,
                background: 'color-mix(in srgb, var(--success) 20%, transparent)',
                color: 'var(--success)',
                padding: '1px 6px',
                borderRadius: 4,
                fontWeight: 600
              }}
            >
              {card.data?.platform === 'whatsapp' || card.data?.platform === 'teams' ? 'DIRECT WEB' : 'Direct API (~150ms)'}
            </span>
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{card.data?.time}</span>
        </div>

        {deliveredList.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {deliveredList.map((item) => (
              <span
                key={item.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                  background: 'color-mix(in srgb, var(--info) 20%, transparent)',
                  color: 'var(--info)',
                  padding: '2px 8px',
                  borderRadius: 4,
                  fontWeight: 600
                }}
              >
                <span>#{item.name}</span>
                {item.ts && <span style={{ opacity: 0.6, fontSize: 9 }}>ts:{item.ts.slice(-6)}</span>}
              </span>
            ))}
          </div>
        )}

        <div style={{ fontSize: 12, color: 'var(--text)', background: 'var(--surface-2)', padding: '6px 10px', borderRadius: 4 }}>
          <span>"{card.data?.text}"</span>
        </div>

        {lockedList.length > 0 && onOpenControl && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '6px 10px',
              borderRadius: 4,
              background: 'color-mix(in srgb, var(--warning) 10%, transparent)',
              border: '1px solid color-mix(in srgb, var(--warning) 25%, transparent)',
              fontSize: 11
            }}
          >
            <span style={{ color: 'var(--warning)' }}>
              ⚠️ Write locked for {lockedList.map((c) => `#${c.name}`).join(', ')}
            </span>
            <button
              type="button"
              onClick={onOpenControl}
              style={{
                background: 'color-mix(in srgb, var(--warning) 20%, transparent)',
                border: '1px solid color-mix(in srgb, var(--warning) 40%, transparent)',
                color: 'var(--warning)',
                borderRadius: 4,
                padding: '2px 8px',
                fontSize: 10,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              ⚙️ Unlock in Control
            </button>
          </div>
        )}
      </div>
    )
  }

  if (card.type === 'scrape_trigger') {
    return (
      <div
        style={{
          marginTop: 10,
          padding: '10px 14px',
          background: 'color-mix(in srgb, var(--accent) 8%, transparent)',
          border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12
        }}
      >
        <span style={{ fontSize: 16 }}>🕷️</span>
        <div>
          <strong style={{ color: 'var(--accent-text)' }}>Scrape &amp; Delta Sync Complete: </strong>
          <span style={{ color: 'var(--text)' }}>
            Captured {card.data?.newMessagesCount ?? 0} new message(s) across monitored channels.
          </span>
        </div>
      </div>
    )
  }

  if (card.type === 'schedule_set') {
    const mins = card.data?.intervalMinutes ?? 15
    const label = mins < 1 ? `${Math.round(mins * 60)}s` : `${mins}m`
    return (
      <div
        style={{
          marginTop: 10,
          padding: '10px 14px',
          background: 'color-mix(in srgb, var(--info) 8%, transparent)',
          border: '1px solid color-mix(in srgb, var(--info) 25%, transparent)',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12
        }}
      >
        <span style={{ fontSize: 16 }}>⏱️</span>
        <div>
          <strong style={{ color: 'var(--info)' }}>Automated Scrape Schedule: </strong>
          <span style={{ color: 'var(--text)' }}>
            {card.data?.enabled ? `Active · Polling every ${label}` : 'Paused'}
          </span>
        </div>
      </div>
    )
  }

  if (card.type === 'help_cheatsheet') {
    return (
      <div
        style={{
          marginTop: 10,
          padding: '12px 16px',
          background: 'color-mix(in srgb, var(--accent) 8%, transparent)',
          border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
          borderRadius: 8,
          display: 'flex',
          flexDirection: 'column',
          gap: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-text)', fontWeight: 700, fontSize: 13 }}>
          <span>💡</span>
          <span>Cosmic Command &amp; Mentions Guide</span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, background: 'var(--border)', padding: '3px 8px', borderRadius: 4, color: 'var(--text-secondary)' }}>
            Type <strong style={{ color: 'var(--accent)' }}>@</strong> for Accounts
          </span>
          <span style={{ fontSize: 11, background: 'var(--border)', padding: '3px 8px', borderRadius: 4, color: 'var(--text-secondary)' }}>
            Type <strong style={{ color: 'var(--info)' }}>#</strong> for Channels/Contacts
          </span>
          <span style={{ fontSize: 11, background: 'var(--border)', padding: '3px 8px', borderRadius: 4, color: 'var(--success)' }}>
            Type <strong style={{ color: 'var(--success)' }}>/</strong> for Slash Commands
          </span>
        </div>
      </div>
    )
  }

  return null
}
