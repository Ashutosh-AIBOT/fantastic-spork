// One channel row of the permission matrix: name cell and the four toggles (Dashboard, Agent Read, Agent Write, Auto-Reply).
import type { ProjectSourceChannel } from '../../../../../../shared/dashboard-contract'
import type { WorkspaceControlModalCtx } from './useControlModal'
import { ChannelNameCell } from './ChannelNameCell'
import { ChannelToggle } from './ChannelToggle'

export function ChannelRow({ c, channel }: { c: WorkspaceControlModalCtx; channel: ProjectSourceChannel }): React.JSX.Element {
  const { selectedDashboard, selectedAgentRead, selectedAgentWrite, selectedAutoReply, toggleDashboard, toggleAgentRead, toggleAgentWrite, toggleAutoReply } = c
  const isDash = selectedDashboard.has(channel.id)
  const isRead = selectedAgentRead.has(channel.id)
  const isWrite = selectedAgentWrite.has(channel.id)
  const isAutoReply = selectedAutoReply.has(channel.id)
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(220px, 1fr) 125px 125px 125px 125px',
        alignItems: 'center',
        padding: '8px 16px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
        background:
          isDash || isRead || isWrite || isAutoReply
            ? 'rgba(99, 102, 241, 0.05)'
            : 'transparent',
        transition: 'background 0.12s ease'
      }}
    >
      <ChannelNameCell channel={channel} />
      <ChannelToggle on={isDash} onChange={() => toggleDashboard(channel.id)} label="Enabled" bg="rgba(99, 102, 241, 0.18)" border="rgba(99, 102, 241, 0.5)" accent="#6366f1" color="#a5b4fc" />
      <ChannelToggle on={isRead} onChange={() => toggleAgentRead(channel.id)} label="Read" bg="rgba(16, 185, 129, 0.18)" border="rgba(16, 185, 129, 0.5)" accent="#10b981" color="#6ee7b7" />
      <ChannelToggle on={isWrite} onChange={() => toggleAgentWrite(channel.id)} label="Write" bg="rgba(245, 158, 11, 0.18)" border="rgba(245, 158, 11, 0.5)" accent="#f59e0b" color="#fcd34d" />
      <ChannelToggle on={isAutoReply} onChange={() => toggleAutoReply(channel.id)} label="Auto" bg="rgba(6, 182, 212, 0.18)" border="rgba(6, 182, 212, 0.5)" accent="#06b6d4" color="#67e8f9" title="Real-time automated reply in 1-on-1 DMs and when mentioned in channels" />
    </div>
  )
}
