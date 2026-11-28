// Name cell of one channel row: icon, name, topic and the kind badge.
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'
import { kindLabel } from './helpers'

export function ChannelNameCell({ channel }: { channel: ProjectSourceChannel }): React.JSX.Element {
  return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, paddingRight: 12 }}>
          <span style={{ fontSize: 14, color: channel.isDm ? 'var(--info)' : channel.isPrivate ? 'var(--warning)' : 'var(--accent)' }}>
            {channel.isDm ? '👤' : channel.isPrivate ? '🔒' : '#'}
          </span>
          <div style={{ minWidth: 0, overflow: 'hidden' }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text)',
                textOverflow: 'ellipsis',
                overflow: 'hidden',
                whiteSpace: 'nowrap'
              }}
            >
              {channel.name}
            </div>
            {channel.topic && (
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--text-muted)',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap'
                }}
              >
                {channel.topic}
              </div>
            )}
          </div>
          <span
            style={{
              fontSize: 10,
              color: 'var(--text-muted)',
              background: 'var(--border)',
              padding: '2px 6px',
              borderRadius: 4,
              marginLeft: 'auto',
              flexShrink: 0
            }}
          >
            {kindLabel(channel)}
          </span>
        </div>
  )
}
