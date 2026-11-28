import React from 'react'
import type { CardAddModalCtx } from './use-card-add-state'
import { WorkspaceList } from './WorkspaceList'
import { CustomLinkList } from './CustomLinkList'

export function GlobalLinksTab({ c }: { c: CardAddModalCtx }): React.JSX.Element {
  const { project, profiles, layout, updateLayout, profileGroups } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '17px', fontWeight: 600, color: 'var(--text)' }}>
            🌐 Global Accounts &amp; Profiles
          </h3>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
            Attach any signed-in workspace or custom link directly to <b>{project.name}</b>.
          </p>
        </div>

        {profileGroups.length === 0 ? (
          <div style={{ padding: '36px', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '10px', color: 'var(--text-muted)' }}>
            No global accounts or workspaces authenticated yet.
          </div>
        ) : (
          profileGroups.map((group) => (
            <div
              key={group.profileId}
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                borderRadius: '10px',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '18px' }}>👤</span>
                  <span style={{ fontSize: '15px', fontWeight: 650, color: 'var(--text)' }}>
                    {group.profileName}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(() => {
                    const allGlobalItemIds = profiles.flatMap((prof) => [
                      ...(prof.apps?.slack?.availableWorkspaces ?? []).map((w) => `ws:${prof.id}:${w.teamId}`),
                      ...(prof.customLinks ?? []).map((l) => l.id)
                    ])
                    return (
                      <>
                        <button
                          type="button"
                          className="dash-subtle"
                          style={{ fontSize: 11, padding: '2px 8px' }}
                          onClick={() => {
                            updateLayout({
                              ...layout,
                              custom: {
                                ...layout.custom,
                                activeGlobalItems: allGlobalItemIds,
                                allowedGlobalLinks: allGlobalItemIds
                              }
                            })
                          }}
                        >
                          Activate All
                        </button>
                        <button
                          type="button"
                          className="dash-subtle"
                          style={{ fontSize: 11, padding: '2px 8px' }}
                          onClick={() => {
                            updateLayout({
                              ...layout,
                              custom: {
                                ...layout.custom,
                                allowedGlobalLinks: []
                              }
                            })
                          }}
                        >
                          Hide All
                        </button>
                        <button
                          type="button"
                          className="dash-subtle"
                          style={{ fontSize: 11, padding: '2px 8px', color: 'var(--danger)' }}
                          onClick={() => {
                            updateLayout({
                              ...layout,
                              custom: {
                                ...layout.custom,
                                activeGlobalItems: [],
                                allowedGlobalLinks: []
                              }
                            })
                          }}
                        >
                          Deactivate All
                        </button>
                      </>
                    )
                  })()}
                </div>
              </div>

              {/* Workspaces List with Active/Inactive and Show/Hide Controls */}
              <WorkspaceList c={c} group={group} />

              {/* Custom Links List with Active/Inactive and Show/Hide Controls */}
              <CustomLinkList c={c} group={group} />
            </div>
          ))
        )}
      </div>
    </>
  )
}
