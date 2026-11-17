import React from 'react'
import { CardGlobalTab } from './CardGlobalTab'
import { CardMyTab } from './CardMyTab'
import { CardClientTab } from './CardClientTab'
import type { AddPlatformPageCtx } from './useAddPlatformState'

export function IndividualSection({ c }: { c: AddPlatformPageCtx }): React.JSX.Element {
  const { onClose, onNewProject, cardTab, setCardTab, currentCard } = c
  return (
    <>
      <div>
        {!currentCard ? (
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.5)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '8px',
              padding: '36px',
              textAlign: 'center',
              color: '#94a3b8'
            }}
          >
            <p style={{ margin: 0, fontSize: '15px', color: '#e2e8f0', fontWeight: 500 }}>
              No Project Card Selected
            </p>
            <p style={{ margin: '8px 0 16px', fontSize: '12.5px', color: '#64748b' }}>
              Select a project card from the left sidebar to add platforms, workspaces, or client accounts directly to that card.
            </p>
            {onNewProject && (
              <button
                type="button"
                className="btn primary btn-sm"
                onClick={() => {
                  onClose()
                  onNewProject()
                }}
              >
                📁 Create New Project Card
              </button>
            )}
          </div>
        ) : (
          <div>
            {/* Card Context Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '8px',
                marginBottom: '20px'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#f8fafc' }}>
                    {currentCard.name}
                  </h3>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: 'rgba(99, 102, 241, 0.2)',
                      color: '#a5b4fc',
                      fontWeight: 600
                    }}
                  >
                    Card Scope (Isolated)
                  </span>
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                  Client: <b>{currentCard.clientName}</b> • {currentCard.teamName || 'Workspace'} • {currentCard.sources?.length ?? 0} active sources
                </p>
              </div>

              {/* 3 Workspace Tabs inside Card */}
              <div
                style={{
                  display: 'flex',
                  background: 'rgba(0, 0, 0, 0.35)',
                  borderRadius: '6px',
                  padding: '3px',
                  border: '1px solid rgba(255, 255, 255, 0.08)'
                }}
              >
                <button
                  type="button"
                  onClick={() => setCardTab('global')}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: cardTab === 'global' ? 'rgba(59, 130, 246, 0.25)' : 'transparent',
                    color: cardTab === 'global' ? '#60a5fa' : '#94a3b8'
                  }}
                >
                  🌐 Global Workspaces
                </button>
                <button
                  type="button"
                  onClick={() => setCardTab('my')}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: cardTab === 'my' ? 'rgba(59, 130, 246, 0.25)' : 'transparent',
                    color: cardTab === 'my' ? '#60a5fa' : '#94a3b8'
                  }}
                >
                  👥 My Accounts
                </button>
                <button
                  type="button"
                  onClick={() => setCardTab('client')}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: cardTab === 'client' ? 'rgba(59, 130, 246, 0.25)' : 'transparent',
                    color: cardTab === 'client' ? '#60a5fa' : '#94a3b8'
                  }}
                >
                  🏢 Client Accounts
                </button>
              </div>
            </div>

            {/* Tab 1: Global Workspaces & Links */}
            <CardGlobalTab c={c} />

            {/* Tab 2: My Accounts */}
            <CardMyTab c={c} />

            {/* Tab 3: Client Accounts */}
            <CardClientTab c={c} />
          </div>
        )}
      </div>
    </>
  )
}
