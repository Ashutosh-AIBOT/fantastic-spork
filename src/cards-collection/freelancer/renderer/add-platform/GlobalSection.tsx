import React from 'react'
import { CustomUrlBlock } from './CustomUrlBlock'
import { ConnectedAccountsBlock } from './ConnectedAccountsBlock'
import { PresetsBlock } from './PresetsBlock'
import { AppId, profileDisplayLabel } from '../../../../shared/types'
import { PLATFORMS } from './platform-data'
import { useProfileStore } from '../../../../renderer/src/hooks/useProfiles'
import type { AddPlatformPageCtx } from './useAddPlatformState'

export function GlobalSection({ c }: { c: AddPlatformPageCtx }): React.JSX.Element {
  const { onClose, profiles, selectedProfileId, setSelectedProfileId, setFeedbackMsg } = c
  return (
    <>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#f8fafc' }}>
              Global Platforms &amp; Custom Web Links
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: '#94a3b8' }}>
              Connect workspaces and apps available globally across your main workspace sidebar.
            </p>
          </div>

          {/* Target Profile Selector & Visibility Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>Target Profile:</span>
              <select
                value={selectedProfileId}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                style={{
                  background: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '6px',
                  padding: '5px 10px',
                  fontSize: '12px'
                }}
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {profileDisplayLabel(p)} ({p.displayName})
                  </option>
                ))}
              </select>
            </div>

            {(() => {
              const currentProfile = profiles.find((p) => p.id === selectedProfileId)
              if (!currentProfile) return null
              const isProfileHidden = !!currentProfile.hiddenInSidebar
              return (
                <button
                  type="button"
                  className="btn ghost btn-sm"
                  style={{
                    fontSize: '11.5px',
                    padding: '4px 10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    background: isProfileHidden ? 'rgba(239, 68, 68, 0.12)' : 'rgba(74, 222, 128, 0.12)',
                    color: isProfileHidden ? '#f87171' : '#4ade80',
                    border: `1px solid ${isProfileHidden ? 'rgba(239, 68, 68, 0.3)' : 'rgba(74, 222, 128, 0.3)'}`
                  }}
                  title={isProfileHidden ? 'Profile is hidden in sidebar. Click to show.' : 'Profile is shown in sidebar. Click to hide.'}
                  onClick={async () => {
                    try {
                      const updated = await window.api.profiles.setHiddenInSidebar(currentProfile.id, !isProfileHidden)
                      useProfileStore.setState((prev) => ({
                        profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
                      }))
                      setFeedbackMsg({
                        text: `Profile ${profileDisplayLabel(currentProfile)} is now ${!isProfileHidden ? 'hidden from' : 'shown in'} sidebar!`,
                        error: false
                      })
                    } catch (err: any) {
                      setFeedbackMsg({ text: err.message || 'Failed to update profile visibility', error: true })
                    }
                  }}
                >
                  {isProfileHidden ? '🚫 Profile Hidden in Sidebar (Click to Show)' : '👁 Profile Visible in Sidebar (Click to Hide)'}
                </button>
              )
            })()}
          </div>
        </div>

        {/* Popular Presets */}
        <PresetsBlock c={c} />

        {/* Supported Messaging Platforms */}
        <section className="add-section" style={{ marginBottom: '24px' }}>
          <h4 className="add-section-title" style={{ fontSize: '14.5px', color: '#e2e8f0' }}>
            Supported Messaging Platforms
          </h4>
          <div className="add-platform-list">
            {PLATFORMS.map((platform) => {
              const currentProfile = profiles.find((p) => p.id === selectedProfileId)
              const session = currentProfile && platform.id in currentProfile.apps
                ? currentProfile.apps[platform.id as AppId]
                : null
              const isConnected = session?.sessionStatus === 'signed-in'
              const status = isConnected
                ? 'connected'
                : platform.supported
                  ? 'needs-login'
                  : 'soon'

              return (
                <div
                  key={platform.id}
                  className={`add-platform-row${!platform.supported ? ' is-soon' : ''}`}
                >
                  <div className="add-platform-info">
                    <span className="add-platform-icon">{platform.icon}</span>
                    <span className="add-platform-name">{platform.name}</span>
                    <span className="add-platform-desc">{platform.description}</span>
                  </div>
                  <div className="add-platform-status">
                    <span className={`add-platform-status-dot ${status}`} />
                    <span className="add-platform-status-label">
                      {status === 'connected' ? 'Connected' : status === 'soon' ? 'Soon' : 'Needs login'}
                    </span>
                  </div>
                  {platform.supported && !isConnected ? (
                    <button
                      type="button"
                      className="btn primary btn-sm"
                      onClick={() => onClose()}
                    >
                      Connect
                    </button>
                  ) : platform.supported && isConnected ? (
                    <button type="button" className="btn ghost btn-sm" disabled>
                      Connected
                    </button>
                  ) : (
                    <span className="add-platform-soon-badge">Soon</span>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Custom URL Form */}
        <CustomUrlBlock c={c} />

        {/* Manage Added Websites & Custom Links Section */}
        <ConnectedAccountsBlock c={c} />
      </div>
    </>
  )
}
