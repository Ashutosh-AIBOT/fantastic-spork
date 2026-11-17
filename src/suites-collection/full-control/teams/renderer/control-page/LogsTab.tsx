// Logs tab of the Teams control page: heading and the scrape log list (injected by the core) for this source.
import React from 'react'
import type { TeamsControlCtx } from './useControlModal'

export function LogsTab({ c }: { c: TeamsControlCtx }): React.JSX.Element {
  const { project, source, host } = c
  const ScrapeLogExplorer = host.ScrapeLogs
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
          Teams Scraping &amp; Sync Audit Logs
        </h3>
        <p style={{ margin: '4px 0 0', fontSize: 12, color: '#94a3b8' }}>
          Detailed history of automated and manual sync executions for Teams.
        </p>
      </div>
      <ScrapeLogExplorer projectId={project.id} sourceId={source.id} platform="teams" />
    </div>
  )
}
