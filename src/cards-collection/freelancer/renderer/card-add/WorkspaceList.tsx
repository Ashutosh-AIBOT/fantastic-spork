import React from 'react'
import type { CardAddModalCtx } from './use-card-add-state'

export function WorkspaceList({ c, group }: { c: CardAddModalCtx; group: CardAddModalCtx['profileGroups'][number] }): React.JSX.Element {
  const { profiles, layout, handleToggleActiveGlobalItem, handleToggleAllowedGlobalLink, busy, handleAddWorkspaceFromGlobal } = c
  return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
          Slack Workspaces
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 10 }}>
          {group.slackWorkspaces.map((w) => {
            const wsKey = `ws:${group.profileId}:${w.teamId}`
            const active = layout.custom.activeGlobalItems
            const allowed = layout.custom.allowedGlobalLinks
            const isActive = active === undefined ? true : active.includes(wsKey)
            const isShown = allowed === undefined ? true : allowed.includes(wsKey)
            const allGlobalItemIds = profiles.flatMap((prof) => [
              ...(prof.apps?.slack?.availableWorkspaces ?? []).map((x) => `ws:${prof.id}:${x.teamId}`),
              ...(prof.customLinks ?? []).map((l) => l.id)
            ])

            return (
              <div
                key={`${group.profileId}:${w.teamId}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  background: !isActive ? 'var(--scrim)' : isShown ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : 'var(--surface-2)',
                  border: `1px solid ${!isActive ? 'var(--surface-2)' : isShown ? 'color-mix(in srgb, var(--accent) 35%, transparent)' : 'var(--border)'}`,
                  borderRadius: '8px',
                  opacity: !isActive ? 0.6 : 1
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '16px' }}>🏢</span>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: isActive ? 'var(--text)' : 'var(--text-muted)' }}>
                      {w.teamName}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Slack Workspace</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="dash-subtle"
                    style={{
                      fontSize: 10.5,
                      padding: '2px 6px',
                      color: isActive ? 'var(--success)' : 'var(--text-muted)'
                    }}
                    onClick={() => handleToggleActiveGlobalItem(wsKey, allGlobalItemIds)}
                    title={isActive ? 'Click to deactivate for this card and AI' : 'Click to activate for this card'}
                  >
                    {isActive ? '⚡ Active' : '⏸ Inactive'}
                  </button>

                  {isActive && (
                    <button
                      type="button"
                      className="dash-subtle"
                      style={{
                        fontSize: 10.5,
                        padding: '2px 6px',
                        color: isShown ? 'var(--accent)' : 'var(--text-muted)'
                      }}
                      onClick={() => handleToggleAllowedGlobalLink(wsKey, allGlobalItemIds)}
                      title={isShown ? 'Hide from this card sidebar' : 'Show in this card sidebar'}
                    >
                      {isShown ? '👁 Shown' : '👁‍🗨 Hidden'}
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn ghost"
                    style={{ fontSize: '11px', padding: '3px 7px' }}
                    disabled={busy}
                    onClick={() => void handleAddWorkspaceFromGlobal(group.profileId, w.teamId, w.teamName, 'ours')}
                    title="Add to My Accounts on this card"
                  >
                    + My Acc
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
  )
}
