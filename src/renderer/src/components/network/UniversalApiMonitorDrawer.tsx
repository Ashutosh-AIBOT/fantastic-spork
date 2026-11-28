import React, { useState, useEffect, useRef } from 'react'
import type {
  InterceptedHttpRequest,
  ExtractedAuthTokens,
  NetworkTrafficFilter
} from '../../../../shared/network-contract'

interface UniversalApiMonitorDrawerProps {
  isOpen: boolean
  partitionKey: string
  initialTab?: 'apis' | 'logs' | 'auth'
  onClose: () => void
}

export const UniversalApiMonitorDrawer: React.FC<UniversalApiMonitorDrawerProps> = ({
  isOpen,
  partitionKey,
  initialTab = 'apis',
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'apis' | 'logs' | 'auth'>(initialTab)
  const [requests, setRequests] = useState<InterceptedHttpRequest[]>([])
  const [tokens, setTokens] = useState<ExtractedAuthTokens | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [onlyPolling, setOnlyPolling] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [dockPosition, setDockPosition] = useState<'bottom' | 'right'>('bottom')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab)
    }
  }, [initialTab])

  // Periodic poll of passive network buffer
  useEffect(() => {
    if (!isOpen || !partitionKey) return

    let cancelled = false
    const fetchTraffic = async (): Promise<void> => {
      try {
        const filter: NetworkTrafficFilter = {
          method: selectedMethod !== 'ALL' ? selectedMethod : undefined,
          searchQuery: searchQuery.trim() || undefined,
          onlyPolling: onlyPolling || undefined,
          limit: 150
        }
        const [traffic, authTokens] = await Promise.all([
          window.api.network.getRequests(partitionKey, filter),
          window.api.network.getTokens(partitionKey)
        ])
        if (!cancelled) {
          setRequests(traffic)
          setTokens(authTokens)
        }
      } catch {
        // ignore in background
      }
    }

    void fetchTraffic()
    const interval = setInterval(fetchTraffic, 1000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [isOpen, partitionKey, selectedMethod, searchQuery, onlyPolling])

  const handleCopy = (text: string, keyName: string): void => {
    void navigator.clipboard.writeText(text)
    setCopiedKey(keyName)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const handleClear = async (): Promise<void> => {
    if (!partitionKey) return
    await window.api.network.clear(partitionKey)
    setRequests([])
  }

  if (!isOpen) return null

  const getMethodBadgeClass = (method: string): string => {
    switch (method.toUpperCase()) {
      case 'GET': return 'uam-pill is-info'
      case 'POST': return 'uam-pill is-ok'
      case 'PUT':
      case 'PATCH': return 'uam-pill is-warn'
      case 'DELETE': return 'uam-pill is-bad'
      default: return 'uam-pill'
    }
  }

  return (
    <div className={`uam-drawer ${dockPosition === 'bottom' ? 'is-bottom' : 'is-right'}`}>
      <div className="uam-header">
        <div className="uam-header-left">
          <div className="uam-brand">
            <span className="co-dot-ok" />
            <span>Passive Network Inspector</span>
          </div>
          <div className="uam-tabs">
            <button type="button" onClick={() => setActiveTab('apis')} className={`uam-tab${activeTab === 'apis' ? ' is-active' : ''}`}>
              ⚡ Live APIs ({requests.length})
            </button>
            <button type="button" onClick={() => setActiveTab('logs')} className={`uam-tab${activeTab === 'logs' ? ' is-active' : ''}`}>
              📜 Activity Logs
            </button>
            <button type="button" onClick={() => setActiveTab('auth')} className={`uam-tab${activeTab === 'auth' ? ' is-active' : ''}`}>
              🔑 Auth & Tokens
            </button>
          </div>
        </div>
        <div className="uam-actions">
          <button type="button" onClick={handleClear} className="uam-btn" title="Clear Traffic">Clear</button>
          <button type="button" onClick={() => setDockPosition(dockPosition === 'bottom' ? 'right' : 'bottom')} className="uam-btn" title={`Dock to ${dockPosition === 'bottom' ? 'Right' : 'Bottom'}`}>
            {dockPosition === 'bottom' ? '⬔ Right' : '⬓ Bottom'}
          </button>
          <button type="button" onClick={onClose} className="uam-close" title="Close Drawer">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {activeTab === 'apis' && (
        <div className="uam-filter-bar">
          <input type="text" placeholder="Filter URLs or paths..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="uam-search" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span className="u-muted">Method:</span>
            {['ALL', 'GET', 'POST', 'PUT', 'DELETE'].map((m) => (
              <button key={m} type="button" onClick={() => setSelectedMethod(m)} className={`uam-method-btn${selectedMethod === m ? ' is-active' : ''}`}>{m}</button>
            ))}
          </div>
          <label className="u-sec" style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', marginLeft: 'auto', userSelect: 'none' }}>
            <input type="checkbox" checked={onlyPolling} onChange={(e) => setOnlyPolling(e.target.checked)} className="u-ac" />
            <span>Only Polling (Auto-Repeat)</span>
          </label>
        </div>
      )}

      {activeTab === 'apis' && (
        <div className="uam-body" ref={scrollRef}>
          {requests.length === 0 ? (
            <div className="uam-empty">
              <p>No network traffic captured yet for this partition.</p>
              <p style={{ fontSize: 11, marginTop: 4 }}>Browse any page or log in — all HTTP requests will stream here passively.</p>
            </div>
          ) : (
            <table className="co-table" style={{ fontFamily: 'var(--font-mono)' }}>
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Host & Endpoint</th>
                  <th>Duration</th>
                  <th>Tags</th>
                  <th style={{ textAlign: 'right' }}>Time</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => (
                  <tr key={req.id}>
                    <td><span className={getMethodBadgeClass(req.method)}>{req.method}</span></td>
                    <td>
                      {req.statusCode ? (
                        <span className={req.statusCode < 400 ? 'u-ok' : req.statusCode < 500 ? 'u-warn' : 'u-bad'}>{req.statusCode}</span>
                      ) : <span className="u-muted">-</span>}
                    </td>
                    <td style={{ maxWidth: 420, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={req.url}>
                      <span className="u-muted">{req.hostname}</span>
                      <span className="u-text">{req.pathname}</span>
                    </td>
                    <td className="u-muted">{req.durationMs !== undefined ? `${req.durationMs}ms` : '-'}</td>
                    <td>{req.isPolling && <span className="uam-pill is-info">🔄 Polling ({req.pollIntervalSeconds}s)</span>}</td>
                    <td className="u-muted" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{new Date(req.timestamp).toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="uam-body" style={{ padding: 16, display: 'grid', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          {requests.map((req) => (
            <div key={req.id} className="uam-log-card" style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <span className="u-muted" style={{ fontSize: 11 }}>{new Date(req.timestamp).toLocaleTimeString()}</span>
              <span className={getMethodBadgeClass(req.method)}>{req.method}</span>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <p className="u-text" style={{ margin: 0, wordBreak: 'break-all' }}>{req.url}</p>
                <div className="u-muted" style={{ display: 'flex', gap: 14, fontSize: 11, marginTop: 4 }}>
                  <span>Status: {req.statusCode || 'N/A'}</span>
                  <span>Latency: {req.durationMs ? `${req.durationMs}ms` : 'instant'}</span>
                  {req.isPolling && <span className="u-accent">Recurring poll active</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'auth' && (
        <div className="uam-body" style={{ padding: 20, display: 'grid', gap: 14 }}>
          <p className="u-muted" style={{ margin: 0, fontSize: 12 }}>
            Auth headers and tokens automatically captured from background requests without DOM modification.
          </p>
          <div style={{ display: 'grid', gap: 10 }}>
            <div className="uam-auth-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="u-sec" style={{ fontSize: 12, fontWeight: 600 }}>Authorization: Bearer Token</span>
                {tokens?.bearerToken && (
                  <button type="button" onClick={() => handleCopy(tokens.bearerToken!, 'bearer')} className="co-link-btn">
                    {copiedKey === 'bearer' ? '✓ Copied' : 'Copy'}
                  </button>
                )}
              </div>
              <p className="uam-auth-val">{tokens?.bearerToken || 'No Bearer token captured yet'}</p>
            </div>
            {tokens?.slackClientToken && (
              <div className="uam-auth-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="u-sec" style={{ fontSize: 12, fontWeight: 600 }}>Slack Client Token (xoxc-)</span>
                  <button type="button" onClick={() => handleCopy(tokens.slackClientToken!, 'xoxc')} className="co-link-btn">
                    {copiedKey === 'xoxc' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <p className="uam-auth-val u-ok">{tokens.slackClientToken}</p>
              </div>
            )}
            {tokens?.slackCookie && (
              <div className="uam-auth-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="u-sec" style={{ fontSize: 12, fontWeight: 600 }}>Slack Session Cookie (xoxd-)</span>
                  <button type="button" onClick={() => handleCopy(tokens.slackCookie!, 'xoxd')} className="co-link-btn">
                    {copiedKey === 'xoxd' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <p className="uam-auth-val u-ok">{tokens.slackCookie}</p>
              </div>
            )}
            {tokens?.sessionCookie && (
              <div className="uam-auth-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="u-sec" style={{ fontSize: 12, fontWeight: 600 }}>Session Cookie</span>
                  <button type="button" onClick={() => handleCopy(tokens.sessionCookie!, 'session')} className="co-link-btn">
                    {copiedKey === 'session' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <p className="uam-auth-val u-info">{tokens.sessionCookie}</p>
              </div>
            )}
            {tokens?.apiKey && (
              <div className="uam-auth-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="u-sec" style={{ fontSize: 12, fontWeight: 600 }}>API Key</span>
                  <button type="button" onClick={() => handleCopy(tokens.apiKey!, 'apiKey')} className="co-link-btn">
                    {copiedKey === 'apiKey' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>
                <p className="uam-auth-val u-warn">{tokens.apiKey}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
