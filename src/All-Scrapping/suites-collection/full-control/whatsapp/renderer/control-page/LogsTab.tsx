// Logs tab of the WhatsApp control page: heading and the scrape log list (injected by the core) for this source.
import React from 'react'
import type { WhatsAppControlCtx } from './useControlModal'

export function LogsTab({ c }: { c: WhatsAppControlCtx }): React.JSX.Element {
  const { project, source, host } = c
  const ScrapeLogExplorer = host.ScrapeLogs
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
          WhatsApp Scraping &amp; Sync Audit Logs
        </h3>
        <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
          Detailed history of automated and manual sync executions for WhatsApp.
        </p>
      </div>
      <ScrapeLogExplorer projectId={project.id} sourceId={source.id} platform="whatsapp" />
    </div>
  )
}
