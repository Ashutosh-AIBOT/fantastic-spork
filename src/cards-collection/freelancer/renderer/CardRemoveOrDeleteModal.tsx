import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { DashboardProject } from '../../../shared/dashboard-contract'

export interface CardRemoveOrDeleteModalProps {
  open: boolean
  project: DashboardProject | null
  onClose: () => void
  onHide: (project: DashboardProject) => Promise<void> | void
  onDelete: (projectId: string) => Promise<void> | void
}

export function CardRemoveOrDeleteModal({
  open,
  project,
  onClose,
  onHide,
  onDelete
}: CardRemoveOrDeleteModalProps): React.JSX.Element | null {
  const [showPermanentDeleteSection, setShowPermanentDeleteSection] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setShowPermanentDeleteSection(false)
      setBusy(false)
    }
  }, [open, project])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && open && !busy) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, busy, onClose])

  if (!open || !project || typeof document === 'undefined') return null

  const projectName = project.name || project.teamName || 'Project Card'

  const handleHide = async (): Promise<void> => {
    setBusy(true)
    try {
      await onHide(project)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (): Promise<void> => {
    setBusy(true)
    try {
      await onDelete(project.id)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-action-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--scrim)',
        backdropFilter: 'blur(6px)',
        padding: '16px'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          background: 'var(--surface-1)',
          border: '1px solid color-mix(in srgb, var(--accent) 35%, transparent)',
          borderRadius: '14px',
          boxShadow: '0 24px 48px var(--scrim), 0 0 24px color-mix(in srgb, var(--accent) 15%, transparent)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'modalSlideUp 0.18s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '18px 22px 14px',
            borderBottom: '1px solid var(--border)',
            background: 'color-mix(in srgb, var(--accent) 8%, transparent)'
          }}
        >
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'color-mix(in srgb, var(--accent) 18%, transparent)',
              border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              flexShrink: 0
            }}
          >
            👁️‍🗨️
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3
              id="card-action-title"
              style={{
                margin: 0,
                fontSize: '16px',
                fontWeight: 650,
                color: 'var(--text)'
              }}
            >
              Remove Card from Sidebar
            </h3>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: '12px',
                color: 'var(--text-muted)'
              }}
            >
              Hide from view or permanently delete
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: '18px',
              padding: '4px 8px',
              borderRadius: '6px',
              lineHeight: 1
            }}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <div style={{ fontSize: '14px', color: 'var(--text)', marginBottom: '8px' }}>
              Do you want to Remove or Hide{' '}
              <strong style={{ color: 'var(--text)' }}>{projectName}</strong> from the sidebar?
            </div>
            <div
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                fontSize: '12.5px',
                color: 'var(--text-secondary)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-text)' }}>
                <span>✨</span>
                <span>
                  <strong>Hiding keeps all data safe:</strong> All your chats, sources, channels, and card settings remain intact.
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', marginTop: '2px' }}>
                <span>🔄</span>
                <span>
                  You can make this card visible again anytime by going to the <strong>Profiles</strong> page and clicking <strong>Show in sidebar</strong> on this card.
                </span>
              </div>
            </div>
          </div>

          {/* Primary Action Button: Hide from Sidebar */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              className="btn primary"
              onClick={handleHide}
              disabled={busy}
              style={{
                flex: 1,
                padding: '10px 16px',
                fontSize: '13px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                borderRadius: '8px'
              }}
            >
              <span>👁️‍🗨️</span>
              {busy ? 'Hiding...' : 'Hide from Sidebar'}
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={onClose}
              disabled={busy}
              style={{
                padding: '10px 16px',
                fontSize: '13px',
                borderRadius: '8px'
              }}
            >
              Cancel
            </button>
          </div>

          {/* Secondary Action: Permanent Delete */}
          <div
            style={{
              marginTop: '4px',
              paddingTop: '14px',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            {!showPermanentDeleteSection ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Want to permanently delete this card instead?
                </span>
                <button
                  type="button"
                  onClick={() => setShowPermanentDeleteSection(true)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--danger)',
                    fontSize: '12px',
                    fontWeight: 500,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    padding: '2px 4px'
                  }}
                >
                  Delete Card permanently...
                </button>
              </div>
            ) : (
              <div
                style={{
                  background: 'color-mix(in srgb, var(--danger) 8%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--danger) 25%, transparent)',
                  borderRadius: '8px',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ fontSize: '12px', color: 'var(--danger)' }}>
                  ⚠️ <strong>Permanent Deletion:</strong> This will permanently delete this project card and all its cached sync messages and channel mappings.
                </div>

                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '4px' }}>
                  <button
                    type="button"
                    className="btn ghost btn-sm"
                    onClick={() => setShowPermanentDeleteSection(false)}
                    disabled={busy}
                    style={{ fontSize: '11px', padding: '4px 10px' }}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={busy}
                    style={{
                      background: 'var(--danger)',
                      color: 'var(--text)',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '5px 12px',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {busy ? 'Deleting...' : 'Yes, Permanently Delete Card'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

