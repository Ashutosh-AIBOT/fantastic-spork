import React from 'react'
import type { AddPlatformPageCtx } from './useAddPlatformState'


export function CustomUrlBlock({ c }: { c: AddPlatformPageCtx }): React.JSX.Element | null {
  const { customName, setCustomName, customUrl, setCustomUrl, handleAddGlobalLink } = c
  return (
    <>
      <section className="add-section add-section-custom">
        <h4 className="add-section-title" style={{ fontSize: '14.5px', color: '#e2e8f0' }}>
          Add Any Custom URL
        </h4>
        <p className="add-section-sub" style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>
          Add any HTTPS web link to your sidebar. Partition isolated.
        </p>
        <div className="add-custom-form">
          <div className="add-custom-field">
            <label className="add-custom-label">Name</label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g. Claude Workspace, Linear Team, Jira"
              className="add-custom-input"
            />
          </div>
          <div className="add-custom-field">
            <label className="add-custom-label">URL (https only)</label>
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://example.com"
              className="add-custom-input"
            />
          </div>
          <button
            type="button"
            className="btn primary btn-sm"
            onClick={() => handleAddGlobalLink(customName, customUrl)}
            disabled={!customName.trim() || !customUrl.trim()}
          >
            Add link
          </button>
        </div>
      </section>
    </>
  )
}
