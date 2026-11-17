import React from 'react'
import type { AddPlatformPageCtx } from './useAddPlatformState'


export function CardGlobalTab({ c }: { c: AddPlatformPageCtx }): React.JSX.Element | null {
  const { busy, currentCard, handleAddWorkspaceToCard, profileGroups, cardTab } = c
  if (!currentCard) return null
  return (
    <>
      {cardTab === 'global' && (
        <div>
          <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#94a3b8' }}>
            Add workspaces or links already connected in your global pool to this card:
          </p>
      
          {profileGroups.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
              No global workspaces or connected accounts found.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {profileGroups.map((group) => (
                <div
                  key={group.profileId}
                  style={{
                    background: 'rgba(15, 23, 42, 0.4)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: '8px',
                    padding: '14px'
                  }}
                >
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#e2e8f0', marginBottom: '10px' }}>
                    👤 {group.profileName}
                  </div>
      
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {group.slackWorkspaces.map((ws) => {
                      const isAdded = currentCard.sources?.some(
                        (s) => s.workspaceId === ws.teamId && s.profileId === group.profileId
                      )
      
                      return (
                        <div
                          key={`${group.profileId}:${ws.teamId}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            background: 'rgba(0, 0, 0, 0.25)',
                            borderRadius: '6px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>💬</span>
                            <span style={{ fontSize: '12.5px', color: '#f8fafc', fontWeight: 500 }}>
                              {ws.teamName}
                            </span>
                          </div>
      
                          {isAdded ? (
                            <span style={{ fontSize: '11px', color: '#4ade80', fontWeight: 600 }}>
                              ✓ Added
                            </span>
                          ) : (
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                type="button"
                                className="btn ghost btn-sm"
                                style={{ fontSize: '11px', padding: '3px 8px' }}
                                disabled={busy}
                                onClick={() =>
                                  handleAddWorkspaceToCard(group.profileId, ws.teamId, ws.teamName, 'client')
                                }
                              >
                                + Client
                              </button>
                              <button
                                type="button"
                                className="btn primary btn-sm"
                                style={{ fontSize: '11px', padding: '3px 8px' }}
                                disabled={busy}
                                onClick={() =>
                                  handleAddWorkspaceToCard(group.profileId, ws.teamId, ws.teamName, 'ours')
                                }
                              >
                                + My Account
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}
