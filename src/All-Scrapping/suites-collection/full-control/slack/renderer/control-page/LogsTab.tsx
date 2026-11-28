// Logs tab of the Slack control page: heading and the scrape log list (injected by the core) for this source.
import React from 'react'

import type { WorkspaceControlModalCtx } from './useControlModal'

export function LogsTab({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { project, source, host } = c
  const ScrapeLogExplorer = host.ScrapeLogs
  return (
    <>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <header>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
            🕷️ Workspace Scrape Audit Logs
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
            Live execution history for {project.name}. Shows fetched messages, channel statuses, and timing.
          </p>
        </header>
        <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
          <ScrapeLogExplorer projectId={project.id} projectName={project.name} sourceId={source.id} platform="slack" />
        </div>
      </div>
    </>
  )
}
