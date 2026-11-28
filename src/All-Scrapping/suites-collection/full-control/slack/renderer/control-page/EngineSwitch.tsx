// Active Ingestion Engine switch of the Slack control page nav: Direct API or Browser DOM.
import type { WorkspaceControlModalCtx } from './useControlModal'

export function EngineSwitch({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { engineMode, handleUpdateEngineMode } = c
  return (
    <div
      style={{
        marginTop: 14,
        paddingTop: 14,
        borderTop: '1px solid var(--border)'
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--text-muted)',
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
                ? 'color-mix(in srgb, var(--success) 15%, transparent)'
                : 'var(--surface-2)',
            border:
              engineMode === 'direct_api'
                ? '1px solid color-mix(in srgb, var(--success) 40%, transparent)'
                : '1px solid var(--border)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="workspaceEngineMode"
            value="direct_api"
            checked={engineMode === 'direct_api'}
            onChange={() => void handleUpdateEngineMode('direct_api')}
            style={{ accentColor: 'var(--success)' }}
          />
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: engineMode === 'direct_api' ? 'var(--success)' : 'var(--text-secondary)'
              }}
            >
              ⚡ Direct API Engine
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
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
                ? 'color-mix(in srgb, var(--info) 15%, transparent)'
                : 'var(--surface-2)',
            border:
              engineMode === 'browser'
                ? '1px solid color-mix(in srgb, var(--info) 40%, transparent)'
                : '1px solid var(--border)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="workspaceEngineMode"
            value="browser"
            checked={engineMode === 'browser'}
            onChange={() => void handleUpdateEngineMode('browser')}
            style={{ accentColor: 'var(--info)' }}
          />
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: engineMode === 'browser' ? 'var(--info)' : 'var(--text-secondary)'
              }}
            >
              🌐 Browser DOM Engine
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
              Headless WebContentsView
            </div>
          </div>
        </label>
      </div>
    </div>
  )
}
