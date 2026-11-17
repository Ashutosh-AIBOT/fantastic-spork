import type React from 'react'
import { age, isoMs } from './format'
import type { DashboardData } from './use-dashboard-data'

export function ClientAsk({ d }: { d: DashboardData }): React.ReactElement | null {
  const { project, onSync, requirements, latestRequirements, toggleDeliverable, deliverables, deliverableCounts } = d
  return (
    <section className="dash-block" aria-label="Client ask">
      <div className="dash-block-head">
        <h5>Client ask</h5>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {(project.documents || []).length > 0 ? (
            <span className="dash-muted">{(project.documents || []).length} docs</span>
          ) : null}
          {requirements.length > 0 ? (
            <span className="dash-muted">{requirements.length} total</span>
          ) : null}
        </div>
      </div>
      
      {/* Quick Document Upload / Badge */}
      <div style={{ margin: '8px 0 12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="dash-link"
          style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          onClick={() => {
            const input = document.createElement('input')
            input.type = 'file'
            input.accept = '.docx,.pdf,.txt,.md,.json'
            input.onchange = async (e) => {
              const file = (e.target as HTMLInputElement).files?.[0]
              if (!file) return
              const reader = new FileReader()
              reader.onload = async () => {
                const base64 = (reader.result as string).split(',')[1]
                await window.api.dashboard.uploadDocument({
                  projectId: project.id,
                  name: file.name,
                  mimeType: file.type || 'application/octet-stream',
                  dataBase64: base64
                })
                await onSync()
              }
              reader.readAsDataURL(file)
            }
            input.click()
          }}
        >
          + Upload spec/doc
        </button>
        {(project.documents || []).map((doc) => (
          <span
            key={doc.id}
            style={{
              fontSize: '11px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border)',
              padding: '2px 6px',
              borderRadius: '4px',
              color: 'var(--text-muted)'
            }}
            title={`${doc.name} (${Math.round((doc.sizeBytes || 0) / 1024)} KB)`}
          >
            📄 {doc.name.length > 18 ? doc.name.slice(0, 15) + '…' : doc.name}
          </span>
        ))}
      </div>
      
      {latestRequirements.length === 0 ? (
        <p className="dash-muted">No requirements stated yet.</p>
      ) : (
        <ul className="dash-asks">
          {latestRequirements.map((requirement, index) => (
            <li key={`${requirement.text}-${index}`}>
              <span className="dash-ask-text">{requirement.text}</span>
              {requirement.whenIso && isoMs(requirement.whenIso) > 0 ? (
                <span className="dash-row-age">{age(requirement.whenIso)}</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {deliverables.length > 0 ? (
        <>
          <div
            style={{
              margin: '10px 0 8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '5px'
            }}
          >
            {deliverables.map((d, index) => {
              const currentStatus = d.status || 'not-started'
              return (
                <div
                  key={`${d.name}-${index}`}
                  className="dash-deliverable-row"
                  onClick={() => toggleDeliverable(d.name, currentStatus)}
                  title="Click to toggle status: Not started → In progress → Done"
                >
                  <span className="dash-deliverable-name">
                    <span aria-hidden="true">
                      {currentStatus === 'done'
                        ? '☑'
                        : currentStatus === 'in-progress'
                          ? '⏳'
                          : '☐'}
                    </span>
                    {d.name}
                  </span>
                  <span className={`dash-deliverable-badge is-${currentStatus}`}>
                    {currentStatus === 'in-progress' ? 'In progress' : currentStatus}
                  </span>
                </div>
              )
            })}
          </div>
          <div className="dash-seg" aria-hidden="true">
            {(['done', 'in-progress', 'pending', 'not-started'] as const).map(
              (status) => (
                <span
                  key={status}
                  className={`dash-seg-part is-${status}`}
                  style={{ flexGrow: deliverableCounts[status] }}
                />
              )
            )}
          </div>
          <div className="dash-legend">
            <span>{deliverableCounts.done} done</span>
            <span>{deliverableCounts['in-progress']} in progress</span>
            <span>{deliverableCounts.pending} pending</span>
            <span>{deliverableCounts['not-started']} not started</span>
          </div>
        </>
      ) : null}
    </section>
  )
}
