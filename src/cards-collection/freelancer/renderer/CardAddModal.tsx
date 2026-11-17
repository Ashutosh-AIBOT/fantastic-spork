import React from 'react'

import { useCardAddState, type CardAddModalProps } from './card-add/use-card-add-state'
import { GlobalLinksTab } from './card-add/GlobalLinksTab'
import { MyAccountsTab } from './card-add/MyAccountsTab'
import { ClientAccountsTab } from './card-add/ClientAccountsTab'

export type { CardAddModalProps }

export function CardAddModal(props: CardAddModalProps): React.JSX.Element | null {
  const c = useCardAddState(props)
  const { open, onClose, project, tab, setTab, error, setError, totalGlobalItems, mySourcesCount, clientSourcesCount } = c
  if (!open) return null

  return (
    <div
      className="platform-settings-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      style={{
        zIndex: 1400,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(8px)'
      }}
    >
      <div
        className="add-platform-panel accounts-hub-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Add to ${project.name}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1440px, 98vw)',
          height: 'min(92vh, 920px)',
          maxHeight: 'min(92vh, 920px)',
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          backgroundColor: 'var(--surface-2)',
          borderRadius: '12px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.85)'
        }}
      >
        {/* Top Navbar Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(12, 17, 33, 0.98)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span style={{ fontSize: '22px' }}>➕</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#f8fafc' }}>
                Add to {project.name}
              </h2>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                Attach global profiles, configure team accounts, or add client communication channels for this project card.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                fontSize: '11px',
                padding: '4px 10px',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#cbd5e1'
              }}
            >
              Card: <b>{project.name}</b>
            </span>
            <button
              type="button"
              className="btn ghost btn-sm"
              onClick={onClose}
              aria-label="Close"
              style={{ fontSize: '13px', color: '#94a3b8' }}
            >
              ✕ Close
            </button>
          </div>
        </header>

        {error && (
          <div
            style={{
              padding: '10px 24px',
              background: 'rgba(239, 68, 68, 0.15)',
              borderBottom: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              fontSize: '13px'
            }}
          >
            {error}
          </div>
        )}

        {/* 2-Column Main Layout: Left Navigation Rail & Right Content Canvas */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Left Navigation Rail */}
          <aside
            style={{
              width: '280px',
              borderRight: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'rgba(10, 15, 29, 0.96)',
              padding: '18px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              overflowY: 'auto'
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 650, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px 4px' }}>
              Card Categories
            </div>

            {/* 1. Global Workspaces & Links */}
            <button
              type="button"
              onClick={() => { setTab('global'); setError(null) }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: '8px',
                background: tab === 'global' ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                color: tab === 'global' ? '#60a5fa' : '#cbd5e1',
                border: tab === 'global' ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: tab === 'global' ? 600 : 400,
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>🌐</span>
                <span>Global Accounts</span>
              </div>
              <span style={{ fontSize: '11px', color: '#60a5fa', background: 'rgba(96, 165, 250, 0.1)', padding: '2px 7px', borderRadius: '4px', fontWeight: 600 }}>
                {totalGlobalItems}
              </span>
            </button>

            {/* 2. My Accounts */}
            <button
              type="button"
              onClick={() => { setTab('my'); setError(null) }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: '8px',
                background: tab === 'my' ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                color: tab === 'my' ? '#60a5fa' : '#cbd5e1',
                border: tab === 'my' ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: tab === 'my' ? 600 : 400,
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>👥</span>
                <span>My Accounts</span>
              </div>
              <span style={{ fontSize: '11px', color: '#4ade80', background: 'rgba(74, 222, 128, 0.1)', padding: '2px 7px', borderRadius: '4px', fontWeight: 600 }}>
                {mySourcesCount}
              </span>
            </button>

            {/* 3. Client Accounts */}
            <button
              type="button"
              onClick={() => { setTab('client'); setError(null) }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: '8px',
                background: tab === 'client' ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                color: tab === 'client' ? '#60a5fa' : '#cbd5e1',
                border: tab === 'client' ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid transparent',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: tab === 'client' ? 600 : 400,
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>🏢</span>
                <span>Client Accounts</span>
              </div>
              <span style={{ fontSize: '11px', color: '#a78bfa', background: 'rgba(167, 139, 250, 0.1)', padding: '2px 7px', borderRadius: '4px', fontWeight: 600 }}>
                {clientSourcesCount}
              </span>
            </button>

            {/* Card Scope Badge Widget */}
            <div
              style={{
                marginTop: 'auto',
                padding: '14px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#94a3b8', fontWeight: 650 }}>
                Project Overview
              </span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>
                {project.name}
              </span>
              <span style={{ fontSize: '12px', color: '#64748b' }}>
                Client: {project.clientName || 'Unassigned'}
              </span>
              <span style={{ fontSize: '12px', color: '#64748b' }}>
                Total Sources: {(project.sources ?? []).length}
              </span>
            </div>
          </aside>

          {/* Right Main Content Canvas */}
          <main
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px 32px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              background: 'var(--bg-page)'
            }}
          >
            {/* TAB 1: GLOBAL WORKSPACES & LINKS */}
            {tab === 'global' && <GlobalLinksTab c={c} />}

            {/* TAB 2: MY ACCOUNTS */}
            {tab === 'my' && <MyAccountsTab c={c} />}

            {/* TAB 3: CLIENT ACCOUNTS */}
            {tab === 'client' && <ClientAccountsTab c={c} />}
          </main>
        </div>
      </div>
    </div>
  )
}
