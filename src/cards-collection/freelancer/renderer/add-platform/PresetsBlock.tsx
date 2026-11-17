import React from 'react'
import type { AddPlatformPageCtx } from './useAddPlatformState'
import { POPULAR_PRESETS } from './platform-data'


export function PresetsBlock({ c }: { c: AddPlatformPageCtx }): React.JSX.Element | null {
  const { addingPreset, setAddingPreset, handleAddGlobalLink } = c
  return (
    <>
      <section className="add-section" style={{ marginBottom: '24px' }}>
        <h4 className="add-section-title" style={{ fontSize: '14.5px', color: '#e2e8f0' }}>
          Popular AI Agents &amp; Tools (1-Click Add)
        </h4>
        <p className="add-section-sub" style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>
          Click "+ Add" to instantly bind Claude, ChatGPT, Notion, GitHub and more to your sidebar.
        </p>
      
        <div className="preset-grid">
          {POPULAR_PRESETS.map((preset) => (
            <div key={preset.name} className="preset-card">
              <div className="preset-meta">
                <span className="preset-icon">{preset.icon}</span>
                <div>
                  <div className="preset-name">{preset.name}</div>
                </div>
              </div>
              <button
                type="button"
                className="btn primary btn-sm"
                style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                onClick={async () => {
                  setAddingPreset(preset.name)
                  await handleAddGlobalLink(preset.name, preset.url)
                  setAddingPreset(null)
                }}
                disabled={addingPreset === preset.name}
              >
                {addingPreset === preset.name ? 'Adding…' : '+ Add'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
