// Name cell of one channel row: icon, name, topic and the kind badge.
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'
import { kindLabel } from './helpers'

export function ChannelNameCell({ channel }: { channel: ProjectSourceChannel }): React.JSX.Element {
  return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, paddingRight: 12 }}>
          <span style={{ fontSize: 14, color: channel.isDm ? '#38bdf8' : channel.isPrivate ? '#f59e0b' : '#a855f7' }}>
            {channel.isDm ? '👤' : channel.isPrivate ? '🔒' : '#'}
          </span>
          <div style={{ minWidth: 0, overflow: 'hidden' }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#f8fafc',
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
                  color: '#64748b',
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
              color: '#94a3b8',
              background: 'rgba(255, 255, 255, 0.06)',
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
