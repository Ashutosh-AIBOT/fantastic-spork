import React from 'react'
import type { CardAddModalCtx } from './use-card-add-state'

export function CustomLinkList({ c, group }: { c: CardAddModalCtx; group: CardAddModalCtx['profileGroups'][number] }): React.JSX.Element {
  const { profiles, layout, handleToggleActiveGlobalItem, handleToggleAllowedGlobalLink } = c
  return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
          Custom Tabs &amp; AI Agents
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
          {group.customLinks.map((link) => {
            const active = layout.custom.activeGlobalItems
            const allowed = layout.custom.allowedGlobalLinks
            const isActive = active === undefined ? true : active.includes(link.id)
            const isShown = allowed === undefined ? true : allowed.includes(link.id)
            const allGlobalItemIds = profiles.flatMap((prof) => [
              ...(prof.apps?.slack?.availableWorkspaces ?? []).map((x) => `ws:${prof.id}:${x.teamId}`),
              ...(prof.customLinks ?? []).map((l) => l.id)
            ])

            return (
              <div
                key={link.id}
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ fontSize: '15px' }}>🔗</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: isActive ? 'var(--text)' : 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {link.name}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {link.url}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="dash-subtle"
                    style={{
                      fontSize: 10.5,
                      padding: '2px 6px',
                      color: isActive ? 'var(--success)' : 'var(--text-muted)'
                    }}
                    onClick={() => handleToggleActiveGlobalItem(link.id, allGlobalItemIds)}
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
                      onClick={() => handleToggleAllowedGlobalLink(link.id, allGlobalItemIds)}
                      title={isShown ? 'Hide from this card sidebar' : 'Show in this card sidebar'}
                    >
                      {isShown ? '👁 Shown' : '👁‍🗨 Hidden'}
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn ghost"
                    style={{ fontSize: '11px', padding: '4px 8px', flexShrink: 0 }}
                    onClick={() => window.open(link.url, '_blank')}
                  >
                    Open ↗
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
  )
}
