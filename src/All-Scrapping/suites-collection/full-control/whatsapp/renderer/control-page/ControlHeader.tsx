// Header of the WhatsApp control page: title, subtitle, feedback line, Scrape Now and Close.
import React from 'react'
import type { WhatsAppControlCtx } from './useControlModal'

export function ControlHeader({ c }: { c: WhatsAppControlCtx }): React.JSX.Element {
  const { onClose, project, source, manualSyncing, syncFeedback, handleManualScrapeNow } = c
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 24px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface-1)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ fontSize: 24 }}>💬</span>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>
            WhatsApp Control · {source.workspaceName || project.name}
          </h2>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
            Chat &amp; contact discovery • Rapid ingestion scheduling • Detailed scraping logs
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {syncFeedback && (
          <span style={{ fontSize: 12, color: 'var(--success)', background: 'color-mix(in srgb, var(--success) 14%, transparent)', padding: '4px 10px', borderRadius: 6 }}>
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
            background: 'var(--success)',
            color: 'var(--surface-1)',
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
          aria-label="Close"
          style={{ fontSize: 13, color: 'var(--text-muted)', padding: '6px 12px' }}
        >
          ✕ Close
        </button>
      </div>
    </header>
  )
}
