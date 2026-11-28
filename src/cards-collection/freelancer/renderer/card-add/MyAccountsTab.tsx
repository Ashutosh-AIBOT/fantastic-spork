import React from 'react'
import { getBaseLayoutItems } from '../../../../shared/base-app-presets'
import { POPULAR_PRESETS } from './platform-data'
import type { CardAddModalCtx } from './use-card-add-state'

export function MyAccountsTab({ c }: { c: CardAddModalCtx }): React.JSX.Element {
  const { project, activeLayout, busy, itemPlatform, setItemPlatform, itemName, setItemName, itemUrl, setItemUrl, handleAddCustomAccount, mySourcesCount, handleToggleSourceEnabled, handleRemoveSource } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '17px', fontWeight: 600, color: 'var(--text)' }}>
            👥 My Accounts (Internal Channels &amp; Platforms)
          </h3>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
            Connect internal team channels, portals, or monitoring platforms to <b>{project.name}</b>.
          </p>
        </div>

        {/* Form to Add New */}
        <div
          style={{
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: '10px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}
        >
          <span style={{ fontSize: '13.5px', fontWeight: 650, color: 'var(--text)' }}>
            Attach New Platform / Service
          </span>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 2fr', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: 6 }}>
                Platform
              </label>
              <select
                value={itemPlatform}
                onChange={(e) => setItemPlatform(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text)',
                  fontSize: '13px'
                }}
              >
                <option value="slack">Slack</option>
                <option value="upwork">Upwork</option>
                <option value="teams">Microsoft Teams</option>
                <option value="discord">Discord</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="googlechat">Google Chat</option>
                <option value="custom">Other Web Platform</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: 6 }}>
                Account / Workspace Name
              </label>
              <input
                type="text"
                placeholder="e.g. Core Team Workspace, Internal Chat"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text)',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: 6 }}>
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
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text)',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 8, fontWeight: 600 }}>
              Quick Suggestions:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {POPULAR_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setItemName(preset.name)
                    setItemUrl(preset.url)
                  }}
                  style={{
                    padding: '5px 10px',
                    fontSize: '11.5px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: '5px',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  {preset.icon} {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <button
              type="button"
              className="btn primary"
              disabled={!itemName.trim() || busy}
              onClick={() => void handleAddCustomAccount('ours')}
              style={{ padding: '8px 18px', fontSize: '13px' }}
            >
              {busy ? 'Adding…' : 'Add to My Accounts'}
            </button>
          </div>
        </div>

        {/* Base Level Permanent Presets (From Global Settings) */}
        {(() => {
          const basePresets = getBaseLayoutItems(activeLayout)
          if (basePresets.length === 0) return null
          return (
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <h4 style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Base Level Websites &amp; Apps ({basePresets.length})
                </h4>
                <span style={{ fontSize: '11px', color: 'var(--accent-text)', background: 'color-mix(in srgb, var(--accent) 15%, transparent)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                  Permanent Base (Cannot be removed)
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 8 }}>
                {basePresets.map((preset) => (
                  <div
                    key={preset.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: '8px',
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <span style={{ fontSize: '16px' }}>
                      {preset.icon || (preset.appId === 'slack' ? '💬' : preset.appId === 'teams' ? '👥' : preset.appId === 'whatsapp' ? '🟢' : '🌐')}
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {preset.name}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {preset.url || (preset.appId ? `Core app: ${preset.appId}` : 'Web preset')}
                      </div>
                    </div>
                    <span style={{ fontSize: '12px', color: 'var(--success)', fontWeight: 700 }} title="Permanent base preset">
                      ✓
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })()}

        {/* Existing Attached Sources in My Accounts */}
        <div>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 600, color: 'var(--text)' }}>
            Custom Connected in My Accounts ({mySourcesCount})
          </h4>
          {mySourcesCount === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', border: '1px dashed var(--border)', borderRadius: '8px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No internal platforms attached to this card yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(project.sources ?? []).filter((s) => s.role === 'ours').map((src) => (
                <div
                  key={src.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: '8px',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: '18px' }}>{src.url ? '🌐' : '🔌'}</span>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text)' }}>
                        {src.workspaceName}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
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
