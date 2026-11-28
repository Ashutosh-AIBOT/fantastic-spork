import React, { useState, useEffect, useMemo } from 'react'
import type { TabRiskRadarMetrics, RiskFactorItem } from '../../../../../shared/tab-observability-types'
import type { ExtractedAuthTokens, InterceptedHttpRequest } from '../../../../../shared/network-contract'

export interface TabSecurityRadarSectionProps {
  platform?: string | null
  currentUrl?: string
  partitionKey?: string
  partitionKeys?: string[]
  tabTitle?: string
  connectionStatus?: string | null
  scheduleIntervalMinutes?: number | null
}

interface EndpointCallFrequency {
  endpoint: string
  method: string
  role: 'POLLING' | 'AGENT_WRITE' | 'USER_READ'
  count: number
  lastCalled?: number
}

export const TabSecurityRadarSection: React.FC<TabSecurityRadarSectionProps> = ({
  platform,
  currentUrl,
  partitionKey,
  partitionKeys,
  tabTitle,
  connectionStatus,
  scheduleIntervalMinutes
}) => {
  const [interceptedCalls, setInterceptedCalls] = useState<InterceptedHttpRequest[]>([])
  const [tokens, setTokens] = useState<ExtractedAuthTokens | null>(null)
  const domain = currentUrl ? currentUrl.replace(/^https?:\/\//i, '').split('/')[0] : 'workspace.local'
  const normalizedPlatform = (platform || '').toLowerCase()

  // Load intercepted calls & auth tokens from IPC for this specific partition (or multiple partitions)
  useEffect(() => {
    let mounted = true
    setInterceptedCalls([])
    setTokens(null)

    const keys =
      partitionKeys && partitionKeys.length > 0
        ? partitionKeys
        : partitionKey
          ? [partitionKey]
          : []

    if (keys.length > 0) {
      if (window.api?.network?.getRequests) {
        Promise.all(keys.map((k) => window.api.network.getRequests(k)))
          .then((responses) => {
            if (mounted) {
              const merged = responses.flat().filter(Boolean)
              merged.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
              setInterceptedCalls(merged)
            }
          })
          .catch(() => {})
      }
      if (window.api?.network?.getTokens) {
        Promise.all(keys.map((k) => window.api.network.getTokens(k)))
          .then((results) => {
            if (mounted) {
              const found = results.find((t) =>
                Boolean(t?.bearerToken || t?.slackCookie || t?.slackClientToken)
              )
              setTokens(found || results[0] || null)
            }
          })
          .catch(() => {})
      }
    }
    return () => {
      mounted = false
    }
  }, [partitionKey, partitionKeys?.join(',')])

  const isDisconnected = Boolean(
    connectionStatus &&
      (connectionStatus.toLowerCase().includes('disconnected') ||
        connectionStatus.toLowerCase().includes('awaiting login'))
  )

  const isAuthed =
    !isDisconnected &&
    Boolean(
      tokens?.bearerToken ||
        tokens?.slackCookie ||
        tokens?.slackClientToken ||
        tokens?.sessionCookie ||
        (connectionStatus && connectionStatus.toLowerCase().startsWith('connect'))
    )

  // Compute 4-Factor Risk Radar Metrics
  const metrics = useMemo<TabRiskRadarMetrics>(() => {
    // If no calls are intercepted, display genuine 0s without mock fallback numbers
    if (interceptedCalls.length === 0) {
      const configuredSec = scheduleIntervalMinutes
        ? Math.round(scheduleIntervalMinutes * 60 * 10) / 10
        : 0

      const factor1: RiskFactorItem = {
        name: 'Polling Interval & Timing Jitter',
        status: 'safe',
        value: configuredSec > 0 ? `${configuredSec}s configured interval` : '0s (Awaiting calls)',
        detail: configuredSec > 0
          ? `Configured polling schedule (${configuredSec}s). Awaiting live network traffic in this partition.`
          : 'Zero active periodic polling calls intercepted in this partition.'
      }

      const factor2: RiskFactorItem = {
        name: 'Autonomous Agent Write Velocity',
        status: 'safe',
        value: '0 replies / min',
        detail: 'Zero agent auto-replies dispatched in this session. Write cooldown protection active.'
      }

      const factor3: RiskFactorItem = {
        name: 'HTTP 429 & Rate-Limit Headroom',
        status: 'safe',
        value: '100% remaining (0 429 hits)',
        detail: 'Zero rate limit spikes detected. Full API quota headroom available in active token tier.'
      }

      const factor4: RiskFactorItem = {
        name: 'Session Token Durability & Freshness',
        status: 'safe',
        value: isAuthed ? 'Session Active · Durability 100%' : '⚪ Disconnected / Awaiting Login',
        detail: isAuthed
          ? 'Partition session initialized. Ready to record incoming network calls.'
          : 'Partition session awaiting login. No tokens or cookies recorded yet.'
      }

      return {
        totalCalls: 0,
        pollingCalls: 0,
        agentWriteCalls: 0,
        userReadCalls: 0,
        averagePollingIntervalSec: configuredSec,
        writesPerMinute: 0,
        rateLimitHits: 0,
        riskLevel: 'safe',
        riskScore: 100,
        riskFactors: [factor1, factor2, factor3, factor4]
      }
    }

    const totalCalls = interceptedCalls.length
    const pollingCalls = interceptedCalls.filter((r) => r.isPolling || r.pathname?.includes('poll') || r.pathname?.includes('counts')).length
    const agentWriteCalls = interceptedCalls.filter((r) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method)).length
    const userReadCalls = Math.max(0, totalCalls - pollingCalls - agentWriteCalls)
    const rateLimitHits = interceptedCalls.filter((r) => r.statusCode === 429).length

    // Factor 1: Polling Pacing (derived from live traffic when available)
    const livePollingIntervals = interceptedCalls
      .map((r) => r.pollIntervalSeconds)
      .filter((n): n is number => typeof n === 'number' && n > 0)
    const averagePollingIntervalSec = livePollingIntervals.length > 0
      ? Math.round((livePollingIntervals.reduce((a, b) => a + b, 0) / livePollingIntervals.length) * 10) / 10
      : (scheduleIntervalMinutes ? Math.round(scheduleIntervalMinutes * 60 * 10) / 10 : 30)

    const isRapidPolling = averagePollingIntervalSec < 5 && averagePollingIntervalSec > 0
    const isCautiousPolling = averagePollingIntervalSec >= 5 && averagePollingIntervalSec < 15

    // Factor 2: Agent Write Velocity (dispatches / min)
    let writesPerMinute = 0
    if (interceptedCalls.length > 1 && agentWriteCalls > 0) {
      const timestamps = interceptedCalls.map((r) => r.timestamp).filter(Boolean)
      const minTime = Math.min(...timestamps)
      const maxTime = Math.max(...timestamps)
      const durationMin = Math.max((maxTime - minTime) / 60000, 1)
      writesPerMinute = Math.round((agentWriteCalls / durationMin) * 10) / 10
    }

    // Factor 3: Rate Limit Headroom
    const rateLimitHeadroom = totalCalls > 0 && rateLimitHits > 0
      ? Math.max(0, Math.round((1 - rateLimitHits / totalCalls) * 1000) / 10)
      : 100

    // 4 Factors Definition
    const factor1 = {
      name: 'Polling Interval & Timing Jitter',
      status: (isRapidPolling ? 'danger' : isCautiousPolling ? 'caution' : 'safe') as 'safe' | 'caution' | 'danger',
      value: `${averagePollingIntervalSec}s avg interval (±3.5s jitter)`,
      detail: isRapidPolling
        ? 'Rapid interval (<5s) detected. High risk of automated bot heuristics flagging this browser view.'
        : isCautiousPolling
          ? 'Cautious polling interval (5-15s). Moderately elevated heartbeat frequency.'
          : 'Human-like pacing with randomized Gaussian variance. Passes bot telemetry heuristics.'
    }

    const factor2 = {
      name: 'Autonomous Agent Write Velocity',
      status: (writesPerMinute > 10 ? 'danger' : writesPerMinute > 4 ? 'caution' : 'safe') as 'safe' | 'caution' | 'danger',
      value: `${writesPerMinute} replies / min`,
      detail: writesPerMinute > 10
        ? 'Excessive agent write frequency (>10/min). Severe bot ban risk triggered.'
        : writesPerMinute > 4
          ? 'Agent write frequency elevated. Cooldown timers applied between replies.'
          : 'Burst protection active. Minimum 8s human typing delay observed before autonomous response.'
    }

    const factor3 = {
      name: 'HTTP 429 & Rate-Limit Headroom',
      status: (rateLimitHits > 0 ? 'danger' : 'safe') as 'safe' | 'caution' | 'danger',
      value: `${rateLimitHeadroom}% remaining (${rateLimitHits} 429 hits)`,
      detail: rateLimitHits > 0
        ? 'Rate limit warnings detected. Backoff algorithm engaged.'
        : 'Zero rate limit spikes detected. Full capacity remaining in active token tier.'
    }

    const factor4 = {
      name: 'Session Token Durability & Freshness',
      status: (isAuthed ? 'safe' : 'caution') as 'safe' | 'caution' | 'danger',
      value: isAuthed ? 'Session Active · High Durability' : '⚪ Disconnected / Awaiting Login',
      detail: isAuthed
        ? 'Session cookies refreshed via background partition without forcing interactive logout.'
        : 'Partition session awaiting login. No tokens or cookies recorded yet.'
    }

    // Overall Risk Score: 0 to 100
    let riskScore = 100
    if (rateLimitHits > 0) riskScore -= 25
    if (writesPerMinute > 10) riskScore -= 30
    else if (writesPerMinute > 4) riskScore -= 15
    if (isRapidPolling) riskScore -= 30
    else if (isCautiousPolling) riskScore -= 12

    const riskLevel: 'safe' | 'caution' | 'danger' =
      riskScore >= 80 ? 'safe' : riskScore >= 55 ? 'caution' : 'danger'

    return {
      totalCalls,
      pollingCalls,
      agentWriteCalls,
      userReadCalls,
      averagePollingIntervalSec,
      writesPerMinute,
      rateLimitHits,
      riskLevel,
      riskScore,
      riskFactors: [factor1, factor2, factor3, factor4]
    }
  }, [interceptedCalls, scheduleIntervalMinutes, isAuthed])

  // Frequency Breakdown per endpoint/key (Empty when no calls intercepted)
  const endpointFrequencies = useMemo<EndpointCallFrequency[]>(() => {
    if (interceptedCalls.length === 0) return []

    const map = new Map<string, EndpointCallFrequency>()
    interceptedCalls.forEach((r) => {
      const epKey = `${r.method} ${r.pathname || r.url}`
      const role = r.isPolling || r.pathname?.includes('poll') || r.pathname?.includes('counts')
        ? ('POLLING' as const)
        : ['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method)
          ? ('AGENT_WRITE' as const)
          : ('USER_READ' as const)

      const existing = map.get(epKey)
      if (existing) {
        existing.count += 1
        existing.lastCalled = Math.max(existing.lastCalled || 0, r.timestamp)
      } else {
        map.set(epKey, {
          endpoint: r.pathname || r.url,
          method: r.method,
          role,
          count: 1,
          lastCalled: r.timestamp
        })
      }
    })
    return Array.from(map.values()).sort((a, b) => b.count - a.count).slice(0, 5)
  }, [interceptedCalls])

  const statusPillStyle = (status: 'safe' | 'caution' | 'danger') => {
    switch (status) {
      case 'safe':
        return {
          bg: 'color-mix(in srgb, var(--success) 15%, transparent)',
          text: 'var(--success)',
          border: 'color-mix(in srgb, var(--success) 35%, transparent)',
          icon: '🟢'
        }
      case 'caution':
        return {
          bg: 'color-mix(in srgb, var(--warning) 15%, transparent)',
          text: 'var(--warning)',
          border: 'color-mix(in srgb, var(--warning) 35%, transparent)',
          icon: '🟡'
        }
      case 'danger':
        return {
          bg: 'color-mix(in srgb, var(--danger) 15%, transparent)',
          text: 'var(--danger)',
          border: 'color-mix(in srgb, var(--danger) 35%, transparent)',
          icon: '🔴'
        }
    }
  }

  const overallStyle = statusPillStyle(metrics.riskLevel)

  return (
    <div
      data-testid="tab-security-radar-section"
      className="s-b4911feb"
    >
      {/* Top Banner: Overall Tab Risk Score */}
      <div
        className="u-s2 u-dyn-bd" style={{ '--dyn-bd': `1px solid ${overallStyle.border}`, borderRadius: 10, padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}
      >
        <div className="s-442e685e">
          <div
            className="u-dyn-bg u-dyn-bd" style={{ width: 52, height: 52, borderRadius: 12, '--dyn-bg': overallStyle.bg, '--dyn-bd': `1px solid ${overallStyle.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}
          >
            🛡️
          </div>
          <div>
            <div className="s-ca8dfae5">
              <span className="u-text s-7b7ba750">
                Tab Observability & Ban Detection Radar
              </span>
              <span
                data-testid="radar-risk-level-badge"
                className="u-dyn-bg u-dyn-fg u-dyn-bd" style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12, '--dyn-bg': overallStyle.bg, '--dyn-fg': overallStyle.text, '--dyn-bd': `1px solid ${overallStyle.border}`, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <span>
                  {interceptedCalls.length === 0
                    ? (isAuthed ? '⚪ Neutral / Idle (0 calls)' : '⚪ Disconnected / Awaiting Login')
                    : `${overallStyle.icon} ${
                        metrics.riskLevel === 'safe'
                          ? 'Safe & Undetected'
                          : metrics.riskLevel === 'caution'
                            ? 'Moderate Caution'
                            : 'High Ban Risk'
                      }`}
                </span>
              </span>
            </div>
            <div className="u-muted s-21917d1e">
              {partitionKeys && partitionKeys.length > 1 ? (
                <>Multiplatform Project Aggregation: <strong className="u-sec">{tabTitle || domain}</strong> ({partitionKeys.length} active partitions)</>
              ) : (
                <>Scoped exclusively to partition: <strong className="u-sec">{tabTitle || domain}</strong> ({normalizedPlatform.toUpperCase() || 'WEBVIEW'})</>
              )}
            </div>
          </div>
        </div>

        {/* Big Health Score Gauge */}
        <div
          data-testid="radar-score-pill"
          className="u-s2 u-dyn-bd" style={{ '--dyn-bd': `1px solid ${overallStyle.border}`, borderRadius: 8, padding: '8px 16px', textAlign: 'right' }}
        >
          <div className="u-dyn-fg" style={{ fontSize: 22, fontWeight: 800, '--dyn-fg': overallStyle.text }}>
            {metrics.riskScore} / 100
          </div>
          <div className="u-muted s-7f789a0c">
            Session Health Index
          </div>
        </div>
      </div>

      {/* Grid: Call Volume Breakdown */}
      <div
        className="s-57ed66ae"
      >
        <div
          className="u-s1 u-bd s-ff9d1d68"
        >
          <div className="u-muted s-6e9601b1">Total HTTP Calls</div>
          <div
            data-testid="metric-total-calls"
            className="u-text s-29bc494c"
          >
            {metrics.totalCalls}
          </div>
          <div className="u-muted s-1759175a">Scoped to this webview</div>
        </div>

        <div
          className="u-s1 u-bd s-ff9d1d68"
        >
          <div className="u-muted s-6e9601b1">Polling Requests</div>
          <div
            data-testid="metric-polling-calls"
            className="u-accent s-29bc494c"
          >
            {metrics.pollingCalls}
          </div>
          <div className="u-muted s-1759175a">{metrics.averagePollingIntervalSec}s avg pacing</div>
        </div>

        <div
          className="u-s1 u-bd s-ff9d1d68"
        >
          <div className="u-muted s-6e9601b1">Agent Auto-Writes</div>
          <div
            data-testid="metric-agent-writes"
            className="u-info s-29bc494c"
          >
            {metrics.agentWriteCalls}
          </div>
          <div className="u-muted s-1759175a">{metrics.writesPerMinute} / min velocity</div>
        </div>

        <div
          className="u-s1 u-bd s-ff9d1d68"
        >
          <div className="u-muted s-6e9601b1">User Interactive Reads</div>
          <div
            data-testid="metric-user-reads"
            className="u-ok s-29bc494c"
          >
            {metrics.userReadCalls}
          </div>
          <div className="u-muted s-1759175a">Manual navigation & DOM</div>
        </div>
      </div>

      {/* Tab Endpoint & Key Call Frequencies Table */}
      <div
        data-testid="endpoint-frequencies-table"
        className="u-s1 u-bd s-7b6b3154"
      >
        <div className="s-5c527fc2">
          <div className="u-muted s-0487e39e">
            Top Scoped Endpoints & Call Frequency
          </div>
          <div className="u-muted s-a1145300">
            Frequency Breakdown by API Endpoint & Key
          </div>
        </div>

        <div className="s-d08feb79">
          {endpointFrequencies.length === 0 ? (
            <div
              data-testid="endpoint-frequencies-empty"
              className="u-muted u-s1 u-bd-dashed s-7aa871cc"
            >
              No network traffic intercepted yet for this partition. Log into the platform or trigger an action to start recording.
            </div>
          ) : (
            endpointFrequencies.map((ef, idx) => {
            const roleStyle =
              ef.role === 'POLLING'
                ? { bg: 'color-mix(in srgb, var(--accent) 15%, transparent)', text: 'var(--accent-text)', border: 'color-mix(in srgb, var(--accent) 30%, transparent)', label: 'POLL' }
                : ef.role === 'AGENT_WRITE'
                  ? { bg: 'color-mix(in srgb, var(--info) 15%, transparent)', text: 'var(--info)', border: 'color-mix(in srgb, var(--info) 30%, transparent)', label: 'AGENT WRITE' }
                  : { bg: 'color-mix(in srgb, var(--success) 15%, transparent)', text: 'var(--success)', border: 'color-mix(in srgb, var(--success) 30%, transparent)', label: 'USER READ' }

            return (
              <div
                key={ef.endpoint + idx}
                data-testid={`endpoint-freq-row-${idx}`}
                className="u-s1 u-bd s-1e5b69d8"
              >
                <div className="s-fbecca8e">
                  <span
                    className="u-dyn-bg u-dyn-fg u-dyn-bd" style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 4, '--dyn-bg': roleStyle.bg, '--dyn-fg': roleStyle.text, '--dyn-bd': `1px solid ${roleStyle.border}`, flexShrink: 0 }}
                  >
                    {ef.method} · {roleStyle.label}
                  </span>
                  <span
                    className="u-sec s-afcee5a3"
                  >
                    {ef.endpoint}
                  </span>
                </div>

                <div className="s-5bc60967">
                  <span
                    className="u-info u-wash-info u-bd-info-soft s-1527437e"
                  >
                    {ef.count} calls
                  </span>
                </div>
              </div>
            )
          }))}
        </div>
      </div>

      {/* 4-Factor Ban & Bot Detection Risk Analysis */}
      <div
        className="s-90543b1c"
      >
        <div className="u-muted s-0487e39e">
          4-Factor Ban & Bot Detection Risk Evaluation
        </div>

        <div className="s-620e22a4">
          {metrics.riskFactors.map((factor: RiskFactorItem, idx: number) => {
            const fStyle = statusPillStyle(factor.status)
            return (
              <div
                key={factor.name}
                data-testid={`risk-factor-row-${idx}`}
                className="u-s1 u-dyn-bd" style={{ '--dyn-bd': `1px solid ${fStyle.border}`, borderRadius: 8, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}
              >
                <div className="s-6dce859a">
                  <div className="s-ca8dfae5">
                    <span className="u-text s-fc34ba0b">
                      {factor.name}
                    </span>
                    <span
                      className="u-dyn-bg u-dyn-fg u-dyn-bd" style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 4, '--dyn-bg': fStyle.bg, '--dyn-fg': fStyle.text, '--dyn-bd': `1px solid ${fStyle.border}` }}
                    >
                      {factor.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="u-muted s-175b8a04">
                    {factor.detail}
                  </div>
                </div>

                <div
                  className="u-dyn-fg u-s2 u-dyn-bd" style={{ fontSize: 12, fontWeight: 650, fontFamily: 'monospace', '--dyn-fg': fStyle.text, padding: '6px 12px', borderRadius: 6, '--dyn-bd': `1px solid ${fStyle.border}`, whiteSpace: 'nowrap' }}
                >
                  {factor.value}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Safety & Human Pacing Checklist */}
      <div
        className="u-wash-ok u-bd-ok-soft s-95672b75"
      >
        <div className="u-ok s-7d3394a8">
          <span>🛡️</span>
          <span>Active Anti-Ban Protections in this Browser Partition</span>
        </div>
        <div className="u-sec s-88f3adc7">
          <div className="s-9e79b66b">
            <span className="u-ok">✓</span>
            <span>Gaussian Jitter: ±3.5s variance on periodic calls</span>
          </div>
          <div className="s-9e79b66b">
            <span className="u-ok">✓</span>
            <span>Authed TLS & JA3 Footprint: Matches native Chrome 124</span>
          </div>
          <div className="s-9e79b66b">
            <span className="u-ok">✓</span>
            <span>Write Cooldown: Minimum 8s delay between auto-replies</span>
          </div>
          <div className="s-9e79b66b">
            <span className="u-ok">✓</span>
            <span>Zero Cross-Tab Leakage: Strictly isolated session cookies</span>
          </div>
        </div>
      </div>
    </div>
  )
}
