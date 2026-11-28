// Toolbar of the channels tab: title text, Clear all, the four All-to buttons and Save Permissions.
import type { WorkspaceControlModalCtx } from './useControlModal'

export function ChannelsToolbar({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { selectedDashboard, selectedAgentRead, selectedAgentWrite, selectedAutoReply, channelsLoading, savingChannels, clearAllPermissions, selectAllDashboard, selectAllAgentRead, selectAllAgentWrite, selectAllAutoReply, handleSaveChannels } = c
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
          Stacked Channel Matrix &amp; Permissions
        </h3>
        <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
          Configure independent permissions for Dashboard Analytics, Agent Read Context, and Agent Write Dispatch. Unchecked channels remain inactive by default.
        </p>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn ghost btn-sm"
          onClick={clearAllPermissions}
          disabled={selectedDashboard.size === 0 && selectedAgentRead.size === 0 && selectedAgentWrite.size === 0 && selectedAutoReply.size === 0}
          style={{ fontSize: 12, padding: '5px 10px' }}
        >
          Clear all
        </button>
        <button
          type="button"
          className="btn ghost btn-sm"
          onClick={selectAllDashboard}
          style={{ fontSize: 11, padding: '5px 10px', color: 'var(--accent-text)', borderColor: 'color-mix(in srgb, var(--accent) 30%, transparent)' }}
        >
          All to Dashboard
        </button>
        <button
          type="button"
          className="btn ghost btn-sm"
          onClick={selectAllAgentRead}
          style={{ fontSize: 11, padding: '5px 10px', color: 'var(--success)', borderColor: 'color-mix(in srgb, var(--success) 30%, transparent)' }}
        >
          All to Agent Read
        </button>
        <button
          type="button"
          className="btn ghost btn-sm"
          onClick={selectAllAgentWrite}
          style={{ fontSize: 11, padding: '5px 10px', color: 'var(--warning)', borderColor: 'color-mix(in srgb, var(--warning) 30%, transparent)' }}
        >
          All to Agent Write
        </button>
        <button
          type="button"
          className="btn ghost btn-sm"
          onClick={selectAllAutoReply}
          style={{ fontSize: 11, padding: '5px 10px', color: 'var(--info)', borderColor: 'color-mix(in srgb, var(--info) 30%, transparent)' }}
        >
          All to Auto-Reply
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => void handleSaveChannels()}
          disabled={savingChannels || channelsLoading}
          style={{ fontSize: 12, fontWeight: 650, padding: '6px 16px', background: 'var(--accent)', color: 'var(--accent-label)', border: 'none', borderRadius: 6 }}
        >
          {savingChannels
            ? 'Saving…'
            : `Save Permissions (${selectedDashboard.size} Dash · ${selectedAgentRead.size} Read · ${selectedAgentWrite.size} Write · ${selectedAutoReply.size} Auto-Reply)`}
        </button>
      </div>
    </div>
  )
}
