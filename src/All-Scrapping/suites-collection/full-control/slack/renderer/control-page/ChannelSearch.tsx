// Search box of the channels tab: filters channels and DMs by name or id.
import type { WorkspaceControlModalCtx } from './useControlModal'

export function ChannelSearch({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { channelSearch, setChannelSearch } = c
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px' }}>
      <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>🔍</span>
      <input
        type="text"
        value={channelSearch}
        onChange={(e) => setChannelSearch(e.target.value)}
        placeholder="Search channels or DMs…"
        style={{
          flex: 1,
          background: 'transparent',
          border: 'none',
          color: 'var(--text)',
          fontSize: 13,
          outline: 'none'
        }}
      />
      {channelSearch && (
        <button
          type="button"
          onClick={() => setChannelSearch('')}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 12 }}
        >
          ✕
        </button>
      )}
    </div>
  )
}
