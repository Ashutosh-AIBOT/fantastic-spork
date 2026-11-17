import React from 'react'
import type { CardAddModalCtx } from './use-card-add-state'

export function ClientAccountsTab({ c }: { c: CardAddModalCtx }): React.JSX.Element {
  const { project, busy, itemPlatform, setItemPlatform, itemName, setItemName, itemUrl, setItemUrl, handleAddCustomAccount, clientSourcesCount, handleToggleSourceEnabled, handleRemoveSource } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '17px', fontWeight: 600, color: '#f8fafc' }}>
            🏢 Client Accounts (Communication Channels &amp; Portals)
          </h3>
          <p style={{ margin: 0, fontSize: '13px', color: '#94a3b8' }}>
            Connect client workspaces, portals, or specific project communication links to <b>{project.name}</b>.
          </p>
        </div>

        {/* Form to Add Client Source */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '10px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}
        >
          <span style={{ fontSize: '13.5px', fontWeight: 650, color: '#f8fafc' }}>
            Attach Client Workspace or Channel
          </span>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 2fr', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: 6 }}>
                Platform
              </label>
              <select
                value={itemPlatform}
                onChange={(e) => setItemPlatform(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  background: '#020617',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#fff',
                  fontSize: '13px'
                }}
              >
                <option value="slack">Slack</option>
                <option value="teams">Microsoft Teams</option>
                <option value="discord">Discord</option>
                <option value="upwork">Upwork</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="googlechat">Google Chat</option>
                <option value="custom">Client Portal / Web</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: 6 }}>
                Client Account / Workspace Name
              </label>
              <input
                type="text"
                placeholder="e.g. Client Slack, #client-updates"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  background: '#020617',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#fff',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: 6 }}>
                URL or Portal Link (optional)
              </label>
              <input
                type="text"
                placeholder="https://..."
                value={itemUrl}
                onChange={(e) => setItemUrl(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  background: '#020617',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#fff',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <button
              type="button"
              className="btn primary"
              disabled={!itemName.trim() || busy}
              onClick={() => void handleAddCustomAccount('client')}
              style={{ padding: '8px 18px', fontSize: '13px' }}
            >
              {busy ? 'Adding…' : 'Add to Client Accounts'}
            </button>
          </div>
        </div>

        {/* Existing Attached Sources in Client Accounts */}
        <div>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>
            Currently Connected in Client Accounts ({clientSourcesCount})
          </h4>
          {clientSourcesCount === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.08)', borderRadius: '8px', color: '#64748b', fontSize: '13px' }}>
              No client platforms attached to this card yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(project.sources ?? []).filter((s) => s.role === 'client').map((src) => (
                <div
                  key={src.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: '8px',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: '18px' }}>{src.url ? '🌐' : '🔌'}</span>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>
                        {src.workspaceName}
                      </div>
                      <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                        {src.url ? src.url : `Platform: ${src.platform ?? 'slack'}`}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="dash-subtle"
                      style={{ fontSize: '11.5px', padding: '4px 10px' }}
                      onClick={() => void handleToggleSourceEnabled(src.id, src.enabled !== false)}
                    >
                      {src.enabled !== false ? '👁 Active' : '👁‍🗨 Paused'}
                    </button>
                    <button
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--danger)',
                        fontSize: '12px',
                        cursor: 'pointer',
                        padding: '4px 8px'
                      }}
                      onClick={() => void handleRemoveSource(src.id)}
                    >
                      ✕ Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
