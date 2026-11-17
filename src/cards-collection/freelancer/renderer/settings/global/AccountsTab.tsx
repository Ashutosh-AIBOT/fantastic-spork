import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function AccountsTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { onAddGoogleAccount, onDeleteProfile, profiles, snapshot, setDeleteProfileTarget, addingLinkForProfileId, setAddingLinkForProfileId, customName, setCustomName, customUrl, setCustomUrl, errorMsg, handleToggleSidebarVisibility, handleToggleLinkVisibility, handleRemoveCustomLink, handleAddCustomLink } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', color: '#f8fafc' }}>
              Accounts & Workspaces Hub
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
              Manage connected accounts, workspace sidebar visibility, and custom links.
            </p>
          </div>
          {onAddGoogleAccount && (
            <button
              type="button"
              className="btn secondary"
              onClick={onAddGoogleAccount}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              + Add Google Account
            </button>
          )}
        </header>

        {errorMsg && (
          <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.1)', color: '#f87171', borderRadius: 6, fontSize: 13 }}>
            {errorMsg}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {profiles.map((profile) => (
            <div
              key={profile.id}
              style={{
                padding: '16px',
                background: 'rgba(15, 23, 42, 0.4)',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.08)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '16px' }}>👤</span>
                  <span style={{ fontWeight: 600, color: '#f8fafc', fontSize: '14px' }}>
                    {profile.displayName || profile.id}
                  </span>
                  {profile.customName && profile.customName !== profile.displayName && (
                    <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                      ({profile.customName})
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      backgroundColor:
                        profile.googleAuthStatus === 'signed-in'
                          ? 'rgba(34, 197, 94, 0.15)'
                          : 'rgba(239, 68, 68, 0.15)',
                      color:
                        profile.googleAuthStatus === 'signed-in'
                          ? '#4ade80'
                          : '#f87171',
                      fontWeight: 500
                    }}
                  >
                    {profile.googleAuthStatus === 'signed-in' ? '● Verified' : '○ Not Signed In'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => void handleToggleSidebarVisibility(profile)}
                    style={{ fontSize: '12px', padding: '4px 10px', color: profile.hiddenInSidebar ? '#94a3b8' : '#60a5fa' }}
                  >
                    {profile.hiddenInSidebar ? '👁️ Show in Sidebar' : '👁️‍🗨️ Hide from Sidebar'}
                  </button>
                  {onDeleteProfile && (
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => {
                        const linked = (snapshot?.projects ?? [])
                          .filter((p) => p.project.profileId === profile.id)
                          .map((p) => ({
                            id: p.project.id,
                            name: p.project.name || p.project.teamName || 'Card'
                          }))
                        setDeleteProfileTarget({
                          id: profile.id,
                          name: profile.customName || profile.displayName,
                          email: profile.displayName,
                          cards: linked
                        })
                      }}
                      style={{ fontSize: '12px', padding: '4px 10px', color: '#f87171' }}
                      title="Permanently remove account"
                    >
                      🗑️ Delete
                    </button>
                  )}
                </div>
              </div>

              {/* Custom Links for this profile */}
              <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>Custom Web Apps & Links:</span>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => setAddingLinkForProfileId(addingLinkForProfileId === profile.id ? null : profile.id)}
                    style={{ fontSize: '11px', padding: '2px 8px' }}
                  >
                    + Add Link
                  </button>
                </div>

                {addingLinkForProfileId === profile.id && (
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                    <input
                      type="text"
                      placeholder="Name (e.g. Jira)"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      style={{ flex: 1, padding: '6px 10px', fontSize: '12px', background: '#020617', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff', borderRadius: 4 }}
                    />
                    <input
                      type="text"
                      placeholder="URL (https://...)"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      style={{ flex: 2, padding: '6px 10px', fontSize: '12px', background: '#020617', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#fff', borderRadius: 4 }}
                    />
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => void handleAddCustomLink(profile.id)}
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      Save
                    </button>
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {(!profile.customLinks || profile.customLinks.length === 0) && (
                    <span style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic' }}>No custom links added.</span>
                  )}
                  {(profile.customLinks ?? []).map((link) => (
                    <div
                      key={link.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 8px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '4px',
                        fontSize: '12px'
                      }}
                    >
                      <span style={{ color: '#f8fafc' }}>{link.name}</span>
                      <button
                        type="button"
                        onClick={() => void handleToggleLinkVisibility(profile.id, link)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', opacity: link.hiddenInSidebar ? 0.4 : 1 }}
                        title={link.hiddenInSidebar ? 'Hidden in sidebar' : 'Visible in sidebar'}
                      >
                        {link.hiddenInSidebar ? '🔒' : '👁️'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemoveCustomLink(profile.id, link.id)}
                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                        title="Remove link"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
