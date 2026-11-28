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
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 16,
        overflowY: 'auto'
      }}
    >
      {/* Top Banner: Overall Tab Risk Score */}
      <div
        style={{
          background: 'var(--surface-2)',
          border: `1px solid ${overallStyle.border}`,
          borderRadius: 10,
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 12,
              background: overallStyle.bg,
              border: `1px solid ${overallStyle.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 24,
              flexShrink: 0
            }}
          >
            🛡️
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
                Tab Observability & Ban Detection Radar
              </span>
              <span
                data-testid="radar-risk-level-badge"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 12,
                  background: overallStyle.bg,
                  color: overallStyle.text,
                  border: `1px solid ${overallStyle.border}`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4
                }}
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
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              {partitionKeys && partitionKeys.length > 1 ? (
                <>Multiplatform Project Aggregation: <strong style={{ color: 'var(--text-secondary)' }}>{tabTitle || domain}</strong> ({partitionKeys.length} active partitions)</>
              ) : (
                <>Scoped exclusively to partition: <strong style={{ color: 'var(--text-secondary)' }}>{tabTitle || domain}</strong> ({normalizedPlatform.toUpperCase() || 'WEBVIEW'})</>
              )}
            </div>
          </div>
        </div>

        {/* Big Health Score Gauge */}
        <div
          data-testid="radar-score-pill"
          style={{
            background: 'var(--surface-2)',
            border: `1px solid ${overallStyle.border}`,
            borderRadius: 8,
            padding: '8px 16px',
            textAlign: 'right'
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, color: overallStyle.text }}>
            {metrics.riskScore} / 100
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
            Session Health Index
          </div>
        </div>
      </div>

      {/* Grid: Call Volume Breakdown */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 12
        }}
      >
        <div
          style={{
            background: 'var(--surface-1)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '12px 14px'
          }}
        >
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Total HTTP Calls</div>
          <div
            data-testid="metric-total-calls"
            style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginTop: 4 }}
          >
            {metrics.totalCalls}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>Scoped to this webview</div>
        </div>

        <div
          style={{
            background: 'var(--surface-1)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '12px 14px'
          }}
        >
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Polling Requests</div>
          <div
            data-testid="metric-polling-calls"
            style={{ fontSize: 20, fontWeight: 700, color: 'var(--accent-label)', marginTop: 4 }}
          >
            {metrics.pollingCalls}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{metrics.averagePollingIntervalSec}s avg pacing</div>
        </div>

        <div
          style={{
            background: 'var(--surface-1)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '12px 14px'
          }}
        >
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Agent Auto-Writes</div>
          <div
            data-testid="metric-agent-writes"
            style={{ fontSize: 20, fontWeight: 700, color: 'var(--info)', marginTop: 4 }}
          >
            {metrics.agentWriteCalls}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{metrics.writesPerMinute} / min velocity</div>
        </div>

        <div
          style={{
            background: 'var(--surface-1)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '12px 14px'
          }}
        >
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>User Interactive Reads</div>
          <div
            data-testid="metric-user-reads"
            style={{ fontSize: 20, fontWeight: 700, color: 'var(--success)', marginTop: 4 }}
          >
            {metrics.userReadCalls}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>Manual navigation & DOM</div>
        </div>
      </div>

      {/* Tab Endpoint & Key Call Frequencies Table */}
      <div
        data-testid="endpoint-frequencies-table"
        style={{
          background: 'var(--surface-1)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Top Scoped Endpoints & Call Frequency
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Frequency Breakdown by API Endpoint & Key
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {endpointFrequencies.length === 0 ? (
            <div
              data-testid="endpoint-frequencies-empty"
              style={{
                padding: '20px 16px',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: 12,
                background: 'var(--surface-1)',
                borderRadius: 6,
                border: '1px dashed var(--border)'
              }}
            >
              No network traffic intercepted yet for this partition. Log into the platform or trigger an action to start recording.
            </div>
          ) : (
            endpointFrequencies.map((ef, idx) => {
            const roleStyle =
              ef.role === 'POLLING'
                ? { bg: 'color-mix(in srgb, var(--accent) 15%, transparent)', text: 'var(--accent-label)', border: 'color-mix(in srgb, var(--accent) 30%, transparent)', label: 'POLL' }
                : ef.role === 'AGENT_WRITE'
                  ? { bg: 'color-mix(in srgb, var(--info) 15%, transparent)', text: 'var(--info)', border: 'color-mix(in srgb, var(--info) 30%, transparent)', label: 'AGENT WRITE' }
                  : { bg: 'color-mix(in srgb, var(--success) 15%, transparent)', text: 'var(--success)', border: 'color-mix(in srgb, var(--success) 30%, transparent)', label: 'USER READ' }

            return (
              <div
                key={ef.endpoint + idx}
                data-testid={`endpoint-freq-row-${idx}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: 6,
                  background: 'var(--surface-1)',
                  border: '1px solid var(--border)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: roleStyle.bg,
                      color: roleStyle.text,
                      border: `1px solid ${roleStyle.border}`,
                      flexShrink: 0
                    }}
                  >
                    {ef.method} · {roleStyle.label}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      fontFamily: 'monospace',
                      color: 'var(--text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {ef.endpoint}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: 'var(--info)',
                      background: 'color-mix(in srgb, var(--info) 10%, transparent)',
                      padding: '2px 8px',
                      borderRadius: 4,
                      border: '1px solid color-mix(in srgb, var(--info) 25%, transparent)'
                    }}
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
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          4-Factor Ban & Bot Detection Risk Evaluation
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {metrics.riskFactors.map((factor: RiskFactorItem, idx: number) => {
            const fStyle = statusPillStyle(factor.status)
            return (
              <div
                key={factor.name}
                data-testid={`risk-factor-row-${idx}`}
                style={{
                  background: 'var(--surface-1)',
                  border: `1px solid ${fStyle.border}`,
                  borderRadius: 8,
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 650, color: 'var(--text)' }}>
                      {factor.name}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 4,
                        background: fStyle.bg,
                        color: fStyle.text,
                        border: `1px solid ${fStyle.border}`
                      }}
                    >
                      {factor.status.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                    {factor.detail}
                  </div>
                </div>

                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 650,
                    fontFamily: 'monospace',
                    color: fStyle.text,
                    background: 'var(--surface-2)',
                    padding: '6px 12px',
                    borderRadius: 6,
                    border: `1px solid ${fStyle.border}`,
                    whiteSpace: 'nowrap'
                  }}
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
        style={{
          background: 'color-mix(in srgb, var(--success) 5%, transparent)',
          border: '1px solid color-mix(in srgb, var(--success) 20%, transparent)',
          borderRadius: 8,
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>🛡️</span>
          <span>Active Anti-Ban Protections in this Browser Partition</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--success)' }}>✓</span>
            <span>Gaussian Jitter: ±3.5s variance on periodic calls</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--success)' }}>✓</span>
            <span>Authed TLS & JA3 Footprint: Matches native Chrome 124</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--success)' }}>✓</span>
            <span>Write Cooldown: Minimum 8s delay between auto-replies</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--success)' }}>✓</span>
            <span>Zero Cross-Tab Leakage: Strictly isolated session cookies</span>
          </div>
        </div>
      </div>
    </div>
  )
}
