import React from 'react'
import { AddPlatformNav } from './add-platform/AddPlatformNav'

import { useAddPlatformState, type AddPlatformPageProps } from './add-platform/useAddPlatformState'
import { ObserverSection } from './add-platform/ObserverSection'
import { GlobalSection } from './add-platform/GlobalSection'
import { IndividualSection } from './add-platform/IndividualSection'

export type { AddPlatformPageProps }

export function AddPlatformPage(props: AddPlatformPageProps): React.JSX.Element | null {
  const c = useAddPlatformState(props)
  const { open, onClose, onOpenProfilesHub, onNewProject, onNewProfile, feedbackMsg, setFeedbackMsg, activeSection } = c
  if (!open) return null

  return (
    <div className="add-platform-backdrop" onClick={onClose}>
      <div
        className="add-platform-panel accounts-hub-panel"
        style={{
          width: 'min(1440px, 98vw)',
          height: 'min(92vh, 920px)',
          maxHeight: 'min(92vh, 920px)',
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Add Platform or Web Link Hub"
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
            <span style={{ fontSize: '22px' }}>🌐</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#f8fafc' }}>
                Add Platform or Web Link
              </h2>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                Connect native workspaces or add web links to accounts and project cards.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onOpenProfilesHub && (
              <button
                type="button"
                className="btn ghost btn-sm"
                onClick={() => {
                  onClose()
                  onOpenProfilesHub()
                }}
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                👥 All Profiles
              </button>
            )}
            {onNewProject && (
              <button
                type="button"
                className="btn ghost btn-sm"
                onClick={() => {
                  onClose()
                  onNewProject()
                }}
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                📁 + Project
              </button>
            )}
            {onNewProfile && (
              <button
                type="button"
                className="btn primary btn-sm"
                onClick={() => {
                  onClose()
                  onNewProfile()
                }}
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                👤 + Profile
              </button>
            )}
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

        {feedbackMsg && (
          <div
            style={{
              padding: '8px 24px',
              background: feedbackMsg.error ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              borderBottom: feedbackMsg.error ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
              color: feedbackMsg.error ? '#f87171' : '#34d399',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <span>{feedbackMsg.text}</span>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Two-Column Body */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
          {/* Left Navigation Sidebar */}
          <AddPlatformNav c={c} />

          {/* Right Main Content Panel */}
          <main
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px 32px'
            }}
          >
            {/* VIEW 1: Observer */}
            {activeSection === 'observer' && <ObserverSection c={c} />}

            {/* VIEW 2: Global Accounts */}
            {activeSection === 'global' && <GlobalSection c={c} />}

            {/* VIEW 3: Individual Profile Project Card Level */}
            {activeSection === 'individual' && <IndividualSection c={c} />}
          </main>
        </div>
      </div>
    </div>
  )
}

export default AddPlatformPage
