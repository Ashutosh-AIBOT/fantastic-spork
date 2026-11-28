import React from 'react'
import { DeleteConfirmNoticeModal } from './DeleteConfirmNoticeModal'
import { type SettingsTabKey } from './global-settings-nav'
export type { SettingsTabKey }

import { useSettingsState, type UnifiedSettingsModalProps } from './settings/global/use-settings-state'
import { UnifiedSettingsBody } from './settings/global/UnifiedSettingsBody'

export type { UnifiedSettingsModalProps }

export function UnifiedSettingsModal(props: UnifiedSettingsModalProps): React.JSX.Element | null {
  const c = useSettingsState(props)
  const { open, onClose, activeTab, setActiveTab, isAdvanceMode, setIsAdvanceMode, visibleNavItems, deleteProfileTarget, setDeleteProfileTarget, onDeleteProfile } = c
  if (!open) return null

  return (
    <div
      className="platform-settings-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      style={{ zIndex: 1250 }}
    >
      <div
        className="platform-settings-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Global Settings Hub"
        style={{
          width: 'min(1440px, 98vw)',
          height: 'min(92vh, 920px)',
          maxHeight: 'min(92vh, 920px)',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--surface-2)',
          borderRadius: '14px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 25px 60px -15px var(--scrim)',
          overflow: 'hidden'
        }}
      >
        {/* Header Bar */}
        <header
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--surface-1)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '20px' }}>⚙️</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 600, color: 'var(--text)' }}>
                Cosmic Global Settings Hub
              </h2>
              <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>
                Single source of truth for global preferences, AI keys, team integrations, and accounts.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn ghost"
            onClick={onClose}
            style={{ color: 'var(--text-muted)', fontSize: '13px' }}
          >
            ✕ Close
          </button>
        </header>

        {/* 2-Column Layout */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Left Navigation Rail */}
          <aside
            style={{
              width: '260px',
              borderRight: '1px solid var(--border)',
              background: 'rgba(10, 15, 29, 0.95)',
              padding: '16px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            {/* Advance Settings Mode Switch at top of sidebar */}
            <div
              style={{
                padding: '10px 12px',
                marginBottom: '8px',
                borderRadius: '8px',
                background: isAdvanceMode ? 'color-mix(in srgb, var(--info) 12%, transparent)' : 'var(--surface-2)',
                border: isAdvanceMode ? '1px solid color-mix(in srgb, var(--info) 35%, transparent)' : '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text)' }}>
                  ⚡ Advanced Settings
                </span>
                <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                  {isAdvanceMode ? 'All 9 tabs visible' : 'Basic view (3 tabs)'}
                </span>
              </div>
              <label
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  width: '34px',
                  height: '18px',
                  cursor: 'pointer',
                  margin: 0
                }}
              >
                <input
                  type="checkbox"
                  checked={isAdvanceMode}
                  onChange={(e) => {
                    const next = e.target.checked
                    setIsAdvanceMode(next)
                    try {
                      localStorage.setItem('orbit:settings-advance-mode', String(next))
                    } catch {
                      // ignore localStorage errors
                    }
                    if (!next && activeTab !== 'general' && activeTab !== 'dashboard' && activeTab !== 'advance') {
                      setActiveTab('general')
                    }
                  }}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span
                  style={{
                    position: 'absolute',
                    cursor: 'pointer',
                    inset: 0,
                    backgroundColor: isAdvanceMode ? 'var(--info)' : 'rgba(255, 255, 255, 0.2)',
                    transition: '0.2s',
                    borderRadius: '18px'
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      height: '14px',
                      width: '14px',
                      left: isAdvanceMode ? '18px' : '2px',
                      bottom: '2px',
                      backgroundColor: 'white',
                      transition: '0.2s',
                      borderRadius: '50%'
                    }}
                  />
                </span>
              </label>
            </div>

            {visibleNavItems.map((item) => {
              const active = activeTab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.key)
                    void window.api?.logs?.logAction('nav', 'info', `Switched settings tab to ${item.label}`)
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: active ? 'color-mix(in srgb, var(--info) 15%, transparent)' : 'transparent',
                    color: active ? 'var(--info)' : 'var(--text-muted)',
                    border: active ? '1px solid color-mix(in srgb, var(--info) 30%, transparent)' : '1px solid transparent',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: active ? 600 : 500,
                    textAlign: 'left',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span style={{ fontSize: '16px' }}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              )
            })}
          </aside>

          {/* Right Content Pane */}
          <UnifiedSettingsBody activeTab={activeTab} c={c} />
        </div>
      </div>

      <DeleteConfirmNoticeModal
        open={Boolean(deleteProfileTarget)}
        onClose={() => setDeleteProfileTarget(null)}
        target={deleteProfileTarget ? { type: 'profile', profile: deleteProfileTarget } : null}
        onConfirmProfileDelete={async (profileId, deleteCards) => {
          if (onDeleteProfile) {
            onDeleteProfile(profileId, deleteCards)
          }
          setDeleteProfileTarget(null)
        }}
      />
    </div>
  )
}
