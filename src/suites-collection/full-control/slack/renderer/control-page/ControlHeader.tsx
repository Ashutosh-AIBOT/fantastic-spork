// Header of the Slack control page: title, subtitle, feedback line, Scrape Now and Close.
import type { WorkspaceControlModalCtx } from './useControlModal'

export function ControlHeader({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element | null {
  const { onClose, project, source, manualSyncing, syncFeedback, handleManualScrapeNow } = c
  return (
    <>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 24px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(15, 23, 42, 0.85)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 24 }}>⚙️</span>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
              Workspace Control · {source.workspaceName || project.name}
            </h2>
            <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>
              Channel discovery &amp; selection • Automated scrape scheduling • Detailed scraping logs
            </p>
          </div>
        </div>
      
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {syncFeedback && (
            <span style={{ fontSize: 12, color: '#38bdf8', background: 'rgba(56, 189, 248, 0.12)', padding: '4px 10px', borderRadius: 6 }}>
              {syncFeedback}
            </span>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleManualScrapeNow()}
            disabled={manualSyncing}
            style={{
              fontSize: 12,
              fontWeight: 650,
              padding: '6px 14px',
              background: '#6366f1',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              cursor: manualSyncing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <span>{manualSyncing ? '⏳ Scraping…' : '▶ Scrape Now'}</span>
          </button>
          <button
            type="button"
            className="btn ghost btn-sm"
            onClick={onClose}
            style={{ fontSize: 13, color: '#94a3b8', padding: '6px 12px' }}
          >
            ✕ Close
          </button>
        </div>
      </header>
    </>
  )
}
