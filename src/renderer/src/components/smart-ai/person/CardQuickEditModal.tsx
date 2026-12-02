import React, { useState } from 'react'
import type { DashboardProject, ProjectWorkflowStatus } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'

const STATUSES: readonly ProjectWorkflowStatus[] = ['active', 'stopped', 'completed', 'removed']

/** Modal to edit a project card's name, client, description, and workflow status right from Profile Home. */
export function CardQuickEditModal({ project, onClose }: { project: DashboardProject; onClose: () => void }): React.JSX.Element {
  const [name, setName] = useState(project.name)
  const [clientName, setClientName] = useState(project.clientName)
  const [description, setDescription] = useState(project.description ?? '')
  const [workflowStatus, setWorkflowStatus] = useState<ProjectWorkflowStatus>(project.workflowStatus ?? 'active')
  const [saving, setSaving] = useState(false)

  const handleSave = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      await useDashboardStore.getState().upsertProject({
        ...project,
        name: name.trim(),
        clientName: clientName.trim() || name.trim(),
        description: description.trim(),
        workflowStatus
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="u-scrim s-8a432300" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="u-s1 u-bd u-sh-lg s-0dcf5069" role="dialog" aria-labelledby="quick-edit-card-title">
        <div className="s-f120801a">
          <h3 id="quick-edit-card-title" className="u-text s-a555510d">Edit Project Card</h3>
          <button type="button" onClick={onClose} className="u-ghost" aria-label="Close">✕</button>
        </div>
        <form onSubmit={(e) => void handleSave(e)} className="s-bf6ad35a">
          <div>
            <label className="u-label" htmlFor="edit-card-name">Card Name / Title</label>
            <input id="edit-card-name" data-testid="quick-edit-name" className="u-input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="u-label" htmlFor="edit-card-client">Client / Project Label</label>
            <input id="edit-card-client" data-testid="quick-edit-client" className="u-input" value={clientName} onChange={(e) => setClientName(e.target.value)} />
          </div>
          <div>
            <label className="u-label" htmlFor="edit-card-desc">Description / Scope</label>
            <textarea id="edit-card-desc" data-testid="quick-edit-desc" className="u-input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What this card handles, deliverables, or notes for Xomni..." />
          </div>
          <div>
            <label className="u-label" htmlFor="edit-card-status">Status</label>
            <select id="edit-card-status" data-testid="quick-edit-status" className="u-input" value={workflowStatus} onChange={(e) => setWorkflowStatus(e.target.value as ProjectWorkflowStatus)}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" onClick={onClose} className="u-ghost">Cancel</button>
            <button type="submit" data-testid="quick-edit-save" disabled={saving} className="u-primary">{saving ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
