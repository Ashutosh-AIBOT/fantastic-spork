// Search box of the channels tab: filters channels and DMs by name or id.
import type { WorkspaceControlModalCtx } from './useControlModal'

export function ChannelSearch({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { channelSearch, setChannelSearch } = c
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: 8, padding: '6px 12px' }}>
      <span style={{ fontSize: 13, color: '#94a3b8' }}>🔍</span>
      <input
        type="text"
        value={channelSearch}
        onChange={(e) => setChannelSearch(e.target.value)}
        placeholder="Search channels or DMs…"
        style={{
          flex: 1,
          background: 'transparent',
          border: 'none',
          color: '#f8fafc',
          fontSize: 13,
          outline: 'none'
        }}
      />
      {channelSearch && (
        <button
          type="button"
          onClick={() => setChannelSearch('')}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 12 }}
        >
          ✕
        </button>
      )}
    </div>
  )
}
