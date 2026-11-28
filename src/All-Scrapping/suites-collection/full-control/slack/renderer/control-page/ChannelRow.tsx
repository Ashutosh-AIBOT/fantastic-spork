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
        borderBottom: '1px solid var(--surface-2)',
        background:
          isDash || isRead || isWrite || isAutoReply
            ? 'color-mix(in srgb, var(--accent) 5%, transparent)'
            : 'transparent',
        transition: 'background 0.12s ease'
      }}
    >
      <ChannelNameCell channel={channel} />
      <ChannelToggle on={isDash} onChange={() => toggleDashboard(channel.id)} label="Enabled" bg="color-mix(in srgb, var(--accent) 18%, transparent)" border="color-mix(in srgb, var(--accent) 50%, transparent)" accent='var(--accent)' color='var(--accent-text)' />
      <ChannelToggle on={isRead} onChange={() => toggleAgentRead(channel.id)} label="Read" bg="color-mix(in srgb, var(--success) 18%, transparent)" border="color-mix(in srgb, var(--success) 50%, transparent)" accent='var(--success)' color="#6ee7b7" />
      <ChannelToggle on={isWrite} onChange={() => toggleAgentWrite(channel.id)} label="Write" bg="color-mix(in srgb, var(--warning) 18%, transparent)" border="color-mix(in srgb, var(--warning) 50%, transparent)" accent='var(--warning)' color="#fcd34d" />
      <ChannelToggle on={isAutoReply} onChange={() => toggleAutoReply(channel.id)} label="Auto" bg="rgba(6, 182, 212, 0.18)" border="rgba(6, 182, 212, 0.5)" accent="#06b6d4" color="#67e8f9" title="Real-time automated reply in 1-on-1 DMs and when mentioned in channels" />
    </div>
  )
}
