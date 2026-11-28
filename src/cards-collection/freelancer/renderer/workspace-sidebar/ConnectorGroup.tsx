import type React from 'react'
import NavIcon from '../nav-icons'
import { AppIcon } from '../../../../renderer/src/components/AppIcon'
import { NAV_CONNECTORS, channelSelectionId, connectorOfSelection, type SelectionId } from '../workspace-nav'
import { Row, Chevron } from './parts'
import type { SidebarData } from './use-workspace-sidebar-data'
import type { AppId } from '../../../../shared/types'

export function ConnectorGroup({ d, connector }: { d: SidebarData; connector: (typeof NAV_CONNECTORS)[number] }): React.JSX.Element | null {
  const { sources, nav, channels, onSelect, onToggleConnector, cardSlackAuth, cardAuth, scrapingWorkspaceId, handleScrapeWorkspace, baseItems, isMinimal } = d
    const list = channels[connector.key]
    const entries = list?.entries ?? []
    const open = nav.openConnectors.includes(connector.key)
    const holding =
      !open && connectorOfSelection(nav.selection) === connector.key
    
    // Custom attached platform accounts for this role
    const roleKey = connector.key === 'client' ? 'client' : 'ours'
    const extraSources = sources.filter((s: any) => s.role === roleKey && s.platform && s.platform !== 'slack')
    const isMyAccounts = connector.key === 'team'
    const count = isMyAccounts
      ? baseItems.length + extraSources.length
      : entries.length + extraSources.length
    
    return (
      <div key={connector.key} className="ws-nav-group">
        <button
          type="button"
          className={`ws-nav-groupbtn ws-nav-connector${open ? ' is-open' : ''}${
            holding ? ' is-holding' : ''
          }`}
          aria-expanded={open}
          title={connector.note}
          onClick={() => onToggleConnector(connector.key)}
        >
          <span className="ws-nav-icon">
            <NavIcon name={connector.icon} />
          </span>
          <span className="ws-nav-label">{connector.label}</span>
          {(count > 0 || isMinimal) && (
            <span className="ws-nav-count">
              {count}
            </span>
          )}
          <Chevron open={open} />
        </button>
        {open && (
          <>
            {isMyAccounts ? (
              <>
                {baseItems.map((item) => {
                  const isActive =
                    item.type === 'app'
                      ? item.appId === 'slack'
                        ? nav.selection === 's:team' || (nav.selection && nav.selection.startsWith('c:team'))
                        : nav.selection?.startsWith(`c:${item.appId}`)
                      : nav.selection === `c:preset:${item.id}`
    
                  const handleClick = () => {
                    if (item.type === 'app') {
                      if (item.appId === 'slack') onSelect('s:team')
                      else if (item.appId === 'teams') onSelect('c:teams:main')
                      else if (item.appId === 'whatsapp') onSelect('c:whatsapp:main')
                    } else {
                      onSelect(`c:preset:${item.id}` as SelectionId)
                    }
                  }
    
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`ws-nav-subitem${isActive ? ' is-active' : ''}`}
                      title={item.name}
                      onClick={handleClick}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '4px 12px 4px 28px',
                        width: '100%',
                        textAlign: 'left'
                      }}
                    >
                      <span className="ws-nav-label" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                        {item.type === 'app' && item.appId ? (
                          <AppIcon appId={item.appId} size={13} />
                        ) : (
                          <span style={{ fontSize: 13, flexShrink: 0 }}>{item.icon || '🌐'}</span>
                        )}
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.name}
                        </span>
                      </span>
                      <span className="ws-nav-tag" style={{ fontSize: 10, opacity: 0.7, flexShrink: 0 }}>
                        {item.id === 'slack' && entries.length > 0
                          ? `${entries.length} ch`
                          : item.id === 'slack'
                            ? (cardSlackAuth || cardAuth.slack ? 'Active' : 'Ready')
                            : item.type === 'app' && item.appId
                              ? (cardAuth[item.appId as AppId] ? 'Active' : 'Ready')
                              : 'Web'}
                      </span>
                    </button>
                  )
                })}
                {extraSources.map((src: any) => {
                  const isSlackSource = src.platform === 'slack' || (!src.url && !src.platform)
                  const isThisScraping = scrapingWorkspaceId === src.workspaceId
                  return (
                    <div
                      key={src.id}
                      className="ws-nav-subitem"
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
                        title={src.url ? `${src.workspaceName} (${src.url})` : `${src.workspaceName} (${src.platform})`}
                        onClick={() => onSelect(`c:ours:${src.id}` as SelectionId)}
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
                        <span style={{ fontSize: 13, flexShrink: 0 }}>{src.url ? '🌐' : '🔌'}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>
                          {src.workspaceName}
                        </span>
                      </button>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        {isSlackSource && src.workspaceId && (
                          <button
                            type="button"
                            className="scrape-btn"
                            title={`Scrape messages from ${src.workspaceName}`}
                            disabled={Boolean(scrapingWorkspaceId)}
                            onClick={(e) => {
                              e.stopPropagation()
                              void handleScrapeWorkspace(
                                src.profileId || '',
                                src.workspaceId,
                                src.workspaceName,
                                'ours'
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
                        )}
                        <span className="ws-nav-tag" style={{ fontSize: 10, opacity: 0.7, textTransform: 'capitalize', flexShrink: 0 }}>
                          {src.url ? 'link ↗' : src.platform}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </>
            ) : (
              <>
                {list?.loading && <p className="ws-nav-note">Loading channels…</p>}
                {list?.error && (
                  <p className="ws-nav-note is-error" style={{ fontSize: '11px', lineHeight: 1.4 }}>
                    {list.error.includes('token_revoked')
                      ? 'Client token revoked. Please reconnect token or use Browser Session.'
                      : list.error}
                  </p>
                )}
                {!list?.loading && !list?.error && entries.length === 0 && extraSources.length === 0 && (
                  <p className="ws-nav-note">{connector.note}</p>
                )}
                {entries.map((channel) => (
                  <Row
                    key={channel.id}
                    leaf
                    label={`#${channel.name}`}
                    tag={channel.watched ? 'synced' : undefined}
                    title={channel.name}
                    active={
                      nav.selection === channelSelectionId(connector.key, channel.id)
                    }
                    onClick={() =>
                      onSelect(channelSelectionId(connector.key, channel.id))
                    }
                  />
                ))}
                {extraSources.map((src: any) => {
                  const isSlackSource = src.platform === 'slack' || (!src.url && !src.platform)
                  const isThisScraping = scrapingWorkspaceId === src.workspaceId
                  return (
                    <div
                      key={src.id}
                      className="ws-nav-subitem"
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
                        title={src.url ? `${src.workspaceName} (${src.url})` : `${src.workspaceName} (${src.platform})`}
                        onClick={() => onSelect(`c:client:${src.id}` as SelectionId)}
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
                        <span style={{ fontSize: 13, flexShrink: 0 }}>{src.url ? '🌐' : '🔌'}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>
                          {src.workspaceName}
                        </span>
                      </button>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        {isSlackSource && src.workspaceId && (
                          <button
                            type="button"
                            className="scrape-btn"
                            title={`Scrape messages from ${src.workspaceName}`}
                            disabled={Boolean(scrapingWorkspaceId)}
                            onClick={(e) => {
                              e.stopPropagation()
                              void handleScrapeWorkspace(
                                src.profileId || '',
                                src.workspaceId,
                                src.workspaceName,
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
                        )}
                        <span className="ws-nav-tag" style={{ fontSize: 10, opacity: 0.7, textTransform: 'capitalize', flexShrink: 0 }}>
                          {src.url ? 'link ↗' : src.platform}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </>
            )}
          </>
        )}
      </div>
    )
}
