import { DomainScrapersTab } from './settings/global/DomainScrapersTab'
import { CardDefaultsTab } from './settings/global/CardDefaultsTab'
import { BaseCardsSettingsPanel } from './settings/global/BaseCardsSettingsPanel'
import React from 'react'
import { DeleteConfirmNoticeModal } from './DeleteConfirmNoticeModal'
import { LogsObservabilityTab } from './LogsObservabilityTab'
import { ScrapeLogsTab } from './ScrapeLogsTab'
import { GlobalActivity } from './GlobalActivity'
import { type SettingsTabKey } from './global-settings-nav'
export type { SettingsTabKey }

import { useSettingsState, type UnifiedSettingsModalProps } from './settings/global/use-settings-state'
import { GeneralTab } from './settings/global/GeneralTab'
import { DashboardPrefsTab } from './settings/global/DashboardPrefsTab'
import { AdvanceTab } from './settings/global/AdvanceTab'
import { SidebarTab } from './settings/global/SidebarTab'
import { AiTab } from './settings/global/AiTab'
import { AccountsTab } from './settings/global/AccountsTab'
import { MaintenanceTab } from './settings/global/MaintenanceTab'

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
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.85)',
          overflow: 'hidden'
        }}
      >
        {/* Header Bar */}
        <header
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(15, 23, 42, 0.6)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '20px' }}>⚙️</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 600, color: '#f8fafc' }}>
                Cosmic Global Settings Hub
              </h2>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                Single source of truth for global preferences, AI keys, team integrations, and accounts.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn ghost"
            onClick={onClose}
            style={{ color: '#94a3b8', fontSize: '13px' }}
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
              borderRight: '1px solid rgba(255, 255, 255, 0.08)',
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
                background: isAdvanceMode ? 'rgba(59, 130, 246, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                border: isAdvanceMode ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#f1f5f9' }}>
                  ⚡ Advanced Settings
                </span>
                <span style={{ fontSize: '10.5px', color: '#64748b' }}>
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
                    backgroundColor: isAdvanceMode ? '#3b82f6' : 'rgba(255, 255, 255, 0.2)',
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
                    background: active ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                    color: active ? '#60a5fa' : '#94a3b8',
                    border: active ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid transparent',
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
          <main
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px 32px',
              background: 'var(--bg-page)'
            }}
          >
            {/* TAB: GENERAL / PREFERENCES */}
            {activeTab === 'general' && <GeneralTab c={c} />}

            {activeTab === 'dashboard' && <DashboardPrefsTab c={c} />}

            {activeTab === 'advance' && <AdvanceTab c={c} />}
            {activeTab === 'card-defaults' && <CardDefaultsTab c={c} />}
            {activeTab === 'base-cards' && <BaseCardsSettingsPanel />}
            {activeTab === 'domain-scrapers' && <DomainScrapersTab />}

            {activeTab === 'sidebar' && <SidebarTab c={c} />}

            {activeTab === 'ai' && <AiTab c={c} />}


            {/* TAB: ACCOUNTS & WORKSPACES */}
            {activeTab === 'accounts' && <AccountsTab c={c} />}

            {/* TAB: SYSTEM & MAINTENANCE */}
            {activeTab === 'maintenance' && <MaintenanceTab c={c} />}

            {activeTab === 'logs' && <LogsObservabilityTab />}
            {activeTab === 'activity' && <GlobalActivity />}
            {activeTab === 'scrape-logs' && <ScrapeLogsTab />}
          </main>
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
