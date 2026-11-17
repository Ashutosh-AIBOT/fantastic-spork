// Active Ingestion Engine switch of the Slack control page nav: Direct API or Browser DOM.
import type { WorkspaceControlModalCtx } from './useControlModal'

export function EngineSwitch({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { engineMode, handleUpdateEngineMode } = c
  return (
    <div
      style={{
        marginTop: 14,
        paddingTop: 14,
        borderTop: '1px solid rgba(255, 255, 255, 0.08)'
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: '#64748b',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          padding: '0 8px 8px'
        }}
      >
        Active Ingestion Engine
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '0 4px' }}>
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 10px',
            borderRadius: 6,
            background:
              engineMode === 'direct_api'
                ? 'rgba(16, 185, 129, 0.15)'
                : 'rgba(255,255,255,0.02)',
            border:
              engineMode === 'direct_api'
                ? '1px solid rgba(16, 185, 129, 0.4)'
                : '1px solid rgba(255,255,255,0.06)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="workspaceEngineMode"
            value="direct_api"
            checked={engineMode === 'direct_api'}
            onChange={() => void handleUpdateEngineMode('direct_api')}
            style={{ accentColor: '#10b981' }}
          />
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: engineMode === 'direct_api' ? '#a7f3d0' : '#cbd5e1'
              }}
            >
              ⚡ Direct API Engine
            </div>
            <div style={{ fontSize: 10, color: '#94a3b8' }}>
              ~150ms · Zero missed messages
            </div>
          </div>
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 10px',
            borderRadius: 6,
            background:
              engineMode === 'browser'
                ? 'rgba(59, 130, 246, 0.15)'
                : 'rgba(255,255,255,0.02)',
            border:
              engineMode === 'browser'
                ? '1px solid rgba(59, 130, 246, 0.4)'
                : '1px solid rgba(255,255,255,0.06)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="workspaceEngineMode"
            value="browser"
            checked={engineMode === 'browser'}
            onChange={() => void handleUpdateEngineMode('browser')}
            style={{ accentColor: '#3b82f6' }}
          />
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: engineMode === 'browser' ? '#bfdbfe' : '#cbd5e1'
              }}
            >
              🌐 Browser DOM Engine
            </div>
            <div style={{ fontSize: 10, color: '#94a3b8' }}>
              Headless WebContentsView
            </div>
          </div>
        </label>
      </div>
    </div>
  )
}
