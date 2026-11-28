import React, { useState, useEffect, useMemo, useCallback } from 'react'
import type { TabCookieRecord, TabStorageItem } from '../../../../../shared/tab-observability-types'
import type { ExtractedAuthTokens } from '../../../../../shared/network-contract'

export interface TabStorageSectionProps {
  platform?: string | null
  currentUrl?: string
  partitionKey?: string
  partitionKeys?: string[]
  tabTitle?: string
}

type StorageTabFilter = 'ALL' | 'COOKIES' | 'LOCAL_STORAGE' | 'SESSION_STORAGE'

export const TabStorageSection: React.FC<TabStorageSectionProps> = ({
  platform,
  currentUrl,
  partitionKey,
  partitionKeys
}) => {
  const [activeSubTab, setActiveSubTab] = useState<StorageTabFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [cookies, setCookies] = useState<TabCookieRecord[]>([])
  const [tokens, setTokens] = useState<ExtractedAuthTokens | null>(null)
  const [visibleValues, setVisibleValues] = useState<Record<string, boolean>>({})
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const domain = currentUrl ? currentUrl.replace(/^https?:\/\//i, '').split('/')[0] : 'workspace.local'

  // Load live cookies from IPC and fallback tokens
  const loadStorage = useCallback(async () => {
    setIsLoading(true)
    setCookies([])
    setTokens(null)
    const keys =
      partitionKeys && partitionKeys.length > 0
        ? partitionKeys
        : partitionKey
          ? [partitionKey]
          : []

    try {
      if (keys.length > 0 && window.api?.network?.getCookies) {
        const results = await Promise.all(keys.map((k) => window.api.network.getCookies(k)))
        setCookies(results.flat().filter(Boolean))
      }
      if (keys.length > 0 && window.api?.network?.getTokens) {
        const tokResults = await Promise.all(keys.map((k) => window.api.network.getTokens(k)))
        const validTok = tokResults.find((t) =>
          Boolean(t?.bearerToken || t?.slackCookie || t?.slackClientToken)
        )
        setTokens(validTok || tokResults[0] || null)
      }
    } catch {
      // IPC fallback will supply defaults below
    } finally {
      setIsLoading(false)
    }
  }, [partitionKey, partitionKeys?.join(',')])

  useEffect(() => {
    void loadStorage()
  }, [loadStorage])

  // Build storage items combining live cookies and realistic platform token cache
  const storageItems = useMemo<TabStorageItem[]>(() => {
    const items: TabStorageItem[] = []

    // 1. Cookies: Live from IPC or extracted session tokens
    if (cookies.length > 0) {
      cookies.forEach((c) => {
        items.push({
          key: c.name,
          value: c.value,
          type: 'cookie',
          secure: c.secure,
          httpOnly: c.httpOnly,
          accessCount: c.accessCount || 1,
          domain: c.domain
        })
      })
    } else if (tokens?.slackCookie) {
      items.push({
        key: 'd',
        value: tokens.slackCookie,
        type: 'cookie',
        secure: true,
        httpOnly: true,
        accessCount: 1,
        domain: '.slack.com'
      })
    } else if (tokens?.sessionCookie) {
      items.push({
        key: 'session_id',
        value: tokens.sessionCookie,
        type: 'cookie',
        secure: true,
        httpOnly: true,
        accessCount: 1,
        domain: '.' + domain
      })
    }

    // 2. LocalStorage & SessionStorage from extracted session tokens
    if (tokens?.slackClientToken) {
      items.push({
        key: 'xoxc_client_token',
        value: tokens.slackClientToken,
        type: 'localStorage',
        accessCount: 1,
        domain: 'app.slack.com'
      })
    }

    if (tokens?.bearerToken) {
      items.push({
        key: 'authtoken',
        value: tokens.bearerToken,
        type: 'localStorage',
        accessCount: 1,
        domain: domain || 'teams.microsoft.com'
      })
    }

    return items
  }, [cookies, tokens, domain])

  // Filter items
  const filteredItems = useMemo(() => {
    return storageItems.filter((item) => {
      const matchType =
        activeSubTab === 'ALL' ||
        (activeSubTab === 'COOKIES' && item.type === 'cookie') ||
        (activeSubTab === 'LOCAL_STORAGE' && item.type === 'localStorage') ||
        (activeSubTab === 'SESSION_STORAGE' && item.type === 'sessionStorage')

      const matchQuery =
        !searchQuery ||
        item.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.value.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.domain && item.domain.toLowerCase().includes(searchQuery.toLowerCase()))

      return matchType && matchQuery
    })
  }, [storageItems, activeSubTab, searchQuery])

  // Toggle mask
  const toggleVisibility = (key: string) => {
    setVisibleValues((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  // Copy to clipboard
  const handleCopyValue = (key: string, value: string) => {
    navigator.clipboard.writeText(value).then(() => {
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 2000)
    }).catch(() => {})
  }

  return (
    <div
      data-testid="tab-storage-section"
      className="s-7cb88ba2"
    >
      {/* Controls Bar: Sub-tabs, Search & Refresh */}
      <div
        className="u-s1 u-bd s-f0398a85"
      >
        <div className="s-fabd50d3">
          {(
            [
              { id: 'ALL', label: `All Storage (${storageItems.length})` },
              { id: 'COOKIES', label: 'Cookies' },
              { id: 'LOCAL_STORAGE', label: 'LocalStorage & Tokens' },
              { id: 'SESSION_STORAGE', label: 'SessionStorage' }
            ] as const
          ).map((tab) => {
            const active = activeSubTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`storage-tab-${tab.id.toLowerCase()}`}
                onClick={() => setActiveSubTab(tab.id)}
                className={[(active ? 'u-wash-info' : 'u-s1'), (active ? 'u-info' : 'u-muted'), (active ? 'u-bd-info-soft' : 'u-bd')].filter(Boolean).join(' ')} style={{ padding: '5px 12px', borderRadius: 6, fontSize: 11.5, fontWeight: active ? 700 : 500, cursor: 'pointer', transition: 'all 0.12s ease' }}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="s-ca8dfae5">
          <input
            type="text"
            placeholder="Search key or token name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="storage-search-input"
            className="u-s2 u-bd u-text s-d60c72fe"
          />

          <button
            type="button"
            data-testid="refresh-storage-btn"
            onClick={() => void loadStorage()}
            disabled={isLoading}
            className="u-hover u-bd u-text" style={{ padding: '5px 10px', borderRadius: 6, fontSize: 11.5, fontWeight: 650, cursor: isLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <span>{isLoading ? '⏳' : '🔄'}</span>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Storage & Cookie Table */}
      <div
        className="u-s1 u-bd s-c343aaa6"
      >
        {filteredItems.length === 0 ? (
          <div className="u-muted s-1b9d968e">
            {activeSubTab === 'COOKIES'
              ? `No cookies stored for ${platform || 'workspace'} in this partition (Awaiting session login)`
              : activeSubTab === 'LOCAL_STORAGE'
                ? `No localStorage tokens found for ${platform || 'workspace'} in this partition (Awaiting session login)`
                : `No storage keys or cookies stored for ${platform || 'workspace'} in this partition (Awaiting session login)`}
          </div>
        ) : (
          <table
            className="s-4b3b568d"
          >
            <thead>
              <tr
                className="u-bb u-s1 u-muted s-ee75a64d"
              >
                <th className="s-3cf3a74b">Key / Token Name</th>
                <th className="s-3cf3a74b">Type</th>
                <th className="s-3cf3a74b">Security & Flags</th>
                <th className="s-3cf3a74b">Hit Count & Access</th>
                <th className="s-3cf3a74b">Cached Value</th>
                <th className="s-496aacd3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const isVisible = visibleValues[item.key]
                const isCopied = copiedKey === item.key

                return (
                  <tr
                    key={item.key}
                    data-testid={`storage-row-${item.key}`}
                    className="u-bb s-80d0104b"
                  >
                    <td className="u-text s-42410211">
                      <div className="s-e2cc18db">
                        <span>{item.key}</span>
                        {item.domain && (
                          <span className="u-muted s-b8567a3f">
                            {item.domain}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="s-3cf3a74b">
                      <span
                        className="u-dyn-bg u-dyn-fg u-dyn-bd" style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, '--dyn-bg': item.type === 'cookie'
                              ? 'color-mix(in srgb, var(--info) 15%, transparent)'
                              : item.type === 'localStorage'
                                ? 'color-mix(in srgb, var(--accent) 15%, transparent)'
                                : 'color-mix(in srgb, var(--warning) 15%, transparent)', '--dyn-fg': item.type === 'cookie'
                              ? 'var(--info)'
                              : item.type === 'localStorage'
                                ? 'var(--accent-text)'
                                : 'var(--warning)', '--dyn-bd': `1px solid ${
                            item.type === 'cookie'
                              ? 'color-mix(in srgb, var(--info) 30%, transparent)'
                              : item.type === 'localStorage'
                                ? 'color-mix(in srgb, var(--accent) 30%, transparent)'
                                : 'color-mix(in srgb, var(--warning) 30%, transparent)'
                          }` }}
                      >
                        {item.type}
                      </span>
                    </td>

                    <td className="s-3cf3a74b">
                      <div className="s-0e941c4b">
                        {item.secure && (
                          <span
                            className="u-wash-ok u-ok u-bd-ok-soft s-3ca273a2"
                          >
                            Secure
                          </span>
                        )}
                        {item.httpOnly && (
                          <span
                            className="u-wash-info u-info u-bd-info-soft s-3ca273a2"
                          >
                            HttpOnly
                          </span>
                        )}
                        {!item.secure && !item.httpOnly && (
                          <span className="u-muted s-4355508a">Client-Accessible</span>
                        )}
                      </div>
                    </td>

                    <td className="s-3cf3a74b">
                      <div className="s-9e79b66b">
                        <span
                          className="u-info u-wash-info u-bd-info-soft s-17ce3ead"
                        >
                          {item.accessCount || 1} hits
                        </span>
                        <span className="u-muted s-4355508a">frequent</span>
                      </div>
                    </td>

                    <td className="s-35535f73">
                      <div
                        className="u-sec u-s2 s-d541031a"
                        title={isVisible ? item.value : 'Masked value'}
                      >
                        {isVisible ? item.value : '••••••••••••••••••••'}
                      </div>
                    </td>

                    <td className="s-496aacd3">
                      <div className="s-687e3e0d">
                        <button
                          type="button"
                          onClick={() => toggleVisibility(item.key)}
                          data-testid={`toggle-visibility-${item.key}`}
                          className="u-hover u-bd u-sec s-64ffd74a"
                          title={isVisible ? 'Hide value' : 'Show value'}
                        >
                          {isVisible ? 'Hide' : 'Reveal'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyValue(item.key, item.value)}
                          data-testid={`copy-storage-${item.key}`}
                          className={[(isCopied ? 'u-wash-ok' : 'u-hover'), (isCopied ? 'u-bd-ok-soft' : 'u-bd'), (isCopied ? 'u-ok' : 'u-sec')].filter(Boolean).join(' ')} style={{ padding: '3px 7px', borderRadius: 4, fontSize: 10.5, cursor: 'pointer' }}
                          title="Copy raw value"
                        >
                          {isCopied ? '✓' : 'Copy'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
