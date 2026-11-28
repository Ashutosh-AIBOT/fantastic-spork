import type React from 'react'
import NavIcon from '../nav-icons'
import { type SelectionId } from '../workspace-nav'

import { Chevron } from './parts'
import type { SidebarData } from './use-workspace-sidebar-data'

export function GlobalAccountsGroup({ d }: { d: SidebarData }): React.JSX.Element | null {
  const { nav, onSelect, scrapingWorkspaceId, handleScrapeWorkspace, globalAccountsOpen, setGlobalAccountsOpen, globalProfileGroups, totalGlobalItemsCount, isMinimal, layout } = d
  return (
    <>
      {!isMinimal && !layout.custom.hiddenItems?.['slack']?.includes('global_accounts') && (
        <div className="ws-nav-group" style={{ marginBottom: 4 }}>
          <button
            type="button"
            className={`ws-nav-groupbtn ws-nav-connector${globalAccountsOpen ? ' is-open' : ''}`}
            aria-expanded={globalAccountsOpen}
            title="Workspaces and links available across all profiles"
            onClick={() => setGlobalAccountsOpen((prev) => !prev)}
          >
            <span className="ws-nav-icon">
              <NavIcon name="globe" />
            </span>
            <span className="ws-nav-label" style={{ fontWeight: 600 }}>Global Accounts</span>
            {totalGlobalItemsCount > 0 && (
              <span className="ws-nav-count">{totalGlobalItemsCount}</span>
            )}
            <Chevron open={globalAccountsOpen} />
          </button>
          {globalAccountsOpen && (
            <>
              {globalProfileGroups.length === 0 ? (
                <p className="ws-nav-note">No global accounts or workspaces configured.</p>
              ) : (
                globalProfileGroups.map((group) => (
                  <div key={group.profileId} style={{ marginBottom: 4 }}>
                    <div
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        color: 'var(--text-muted)',
                        padding: '4px 12px 2px 24px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <span>👤 {group.profileName}</span>
                    </div>
                    {group.slackWorkspaces.map((gw) => {
                      const selId = `w:${group.profileId}:${gw.teamId}` as SelectionId
                      const isSelected = nav.selection === selId
                      const isThisScraping = scrapingWorkspaceId === gw.teamId
                      return (
                        <div
                          key={`${group.profileId}:${gw.teamId}`}
                          className={`ws-nav-subitem${isSelected ? ' is-active' : ''}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '4px 8px 4px 28px',
                            width: '100%',
                            gap: 6
                          }}
                        >
                          <button
                            type="button"
                            title={`View ${gw.teamName} (${group.profileName}) inside this card`}
                            onClick={() => onSelect(selId)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              cursor: 'pointer',
                              minWidth: 0,
                              flex: 1,
                              textAlign: 'left',
                              color: 'inherit'
                            }}
                          >
                            <span
                              className="ws-nav-label"
                              style={{
                                fontSize: 12,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              🏢 {gw.teamName}
                            </span>
                          </button>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                            <button
                              type="button"
                              className="scrape-btn"
                              title={`Scrape messages from ${gw.teamName}`}
                              disabled={Boolean(scrapingWorkspaceId)}
                              onClick={(e) => {
                                e.stopPropagation()
                                void handleScrapeWorkspace(
                                  group.profileId,
                                  gw.teamId,
                                  gw.teamName,
                                  'client'
                                )
                              }}
                              style={{
                                background: isThisScraping ? 'color-mix(in srgb, var(--accent) 30%, transparent)' : 'var(--border)',
                                border: '1px solid var(--border-strong)',
                                borderRadius: 4,
                                color: 'var(--text)',
                                cursor: scrapingWorkspaceId ? 'not-allowed' : 'pointer',
                                fontSize: 10,
                                padding: '2px 6px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 3,
                                lineHeight: 1
                              }}
                            >
                              {isThisScraping ? '⏳ Scraping…' : '🕷 Scrape'}
                            </button>
                            <span className="ws-nav-tag" style={{ fontSize: 10, opacity: 0.7 }}>
                              Slack
                            </span>
                          </div>
                        </div>
                      )
                    })}
                    {group.customLinks.map((link) => {
                      const isActive = nav.selection === `c:link:${link.id}` || nav.selection === `c:custom:${link.id}`
                      return (
                        <button
                          key={link.id}
                          type="button"
                          className={`ws-nav-subitem${isActive ? ' is-active' : ''}`}
                          title={`Open ${link.name}: ${link.url}`}
                          onClick={() => {
                            onSelect(`c:link:${link.id}` as SelectionId)
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '4px 12px 4px 28px',
                            width: '100%',
                            textAlign: 'left'
                          }}
                        >
                          <span className="ws-nav-label" style={{ fontSize: 12 }}>
                            🔗 {link.name}
                          </span>
                          <span className="ws-nav-tag" style={{ fontSize: 10, opacity: 0.7 }}>
                            Link
                          </span>
                        </button>
                      )
                    })}
                  </div>
                ))
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}
