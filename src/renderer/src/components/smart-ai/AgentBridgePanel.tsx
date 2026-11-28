import React from 'react'
import type { CardLevelId } from '../../../../shared/card-levels'
import type { AgentScope } from '../../../../shared/contracts/collections'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { slugOfCard } from '../../../../shared/profile-home'
import { personBySlug } from '../../../../voidsplan'
import { useAgentBridge } from './use-agent-bridge'

const pillClass = (active: boolean, online: boolean): string =>
  active && online ? 'badge badge-success' : online ? 'badge badge-warning' : 'badge'

export function AgentBridgePanel({
  project,
  level,
  scope,
  entityId,
  entityTitle
}: {
  project?: DashboardProject
  level?: CardLevelId
  scope?: AgentScope
  entityId?: string
  entityTitle?: string
}): React.JSX.Element {
  const person = personBySlug((project ? slugOfCard(project.id) : undefined) ?? undefined)
  const { status, busy, toggle, sync, registerMcp } = useAgentBridge(person?.id)
  const [copied, setCopied] = React.useState(false)

  const h = status?.hermes; const o = status?.openclaw; const s = status?.syncedItems; const mcp = status?.mcp
  const hConnected = Boolean(h?.connected && h?.online)
  const oConnected = Boolean(o?.connected && o?.online)
  const personArg = person?.id ? ` ${person.id}` : ''
  const scopeFlags = level || entityId ? `${level ? ` --level ${level}` : ''}${scope ? ` --scope ${scope}` : ''}${entityId ? ` --id ${entityId}` : ''}` : ''
  const mcpCmd = `node ${mcp?.scriptPath || '/home/creator/Desktop/Orbit-Dashboards/Cosmic-Browser/scripts/cosmic-card-mcp.mjs'}${personArg}${scopeFlags}`

  const copyConfig = (): void => {
    void navigator.clipboard.writeText(mcpCmd).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div data-testid="agent-bridge-panel" className="s-d8f77eeb">
      <div className="s-5c527fc2">
        <b className="u-text s-88fc482f">
          <span>🔗</span> A2A Agent Bridge
        </b>
        <button
          type="button"
          disabled={busy}
          className="btn btn-secondary btn-sm s-7549df37"
          onClick={() => void sync()}
          title="Manually sync full profile context to connected agents"
        >
          {busy ? 'Syncing…' : 'Sync Profile'}
        </button>
      </div>

      <small className="u-muted s-bb18c5fd">
        Connects Xomni & your Card to local open-source agents with scoped context.
      </small>
      {level || entityTitle ? (
        <div data-testid="scoped-mcp-badge" className="u-info u-wash-info u-bd-info-soft s-308c00a9">
          🔒 Scoped MCP Access: <b>{level ?? 'Card'}</b>{entityTitle ? ` · ${entityTitle}` : ''}
        </div>
      ) : null}

      {/* Hermes */}
      <div className="u-card s-9e2c058b" data-testid="bridge-hermes-card">
        <div className="s-f120801a">
          <span className="u-text s-2fff0c24">Hermes Agent</span>
          <span className={pillClass(Boolean(h?.connected), Boolean(h?.online))}>
            {hConnected ? '● Connected' : h?.online ? '○ Available (:9119)' : '○ Offline'}
          </span>
        </div>
        <small className="u-muted s-a1145300">
          Full Profile & Directives synced to ~/.hermes/USER.md
        </small>
        <button
          type="button"
          disabled={busy || !h?.online}
          className={h?.connected ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
          style={{ justifySelf: 'start', width: 'auto' }}
          onClick={() => void toggle('hermes', !h?.connected)}
        >
          {h?.connected ? 'Disconnect' : 'Connect to Hermes'}
        </button>
      </div>

      {/* OpenClaw */}
      <div className="u-card s-9e2c058b" data-testid="bridge-openclaw-card">
        <div className="s-f120801a">
          <span className="u-text s-2fff0c24">OpenClaw Gateway</span>
          <span className={pillClass(Boolean(o?.connected), Boolean(o?.online))}>
            {oConnected ? '● Connected' : o?.online ? '○ Available (:18789)' : '○ Offline'}
          </span>
        </div>
        <small className="u-muted s-a1145300">
          Full Profile Model synced to ~/.openclaw/workspace/USER.md
        </small>
        <button
          type="button"
          disabled={busy || !o?.online}
          className={o?.connected ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
          style={{ justifySelf: 'start', width: 'auto' }}
          onClick={() => void toggle('openclaw', !o?.connected)}
        >
          {o?.connected ? 'Disconnect' : 'Connect to OpenClaw'}
        </button>
      </div>

      {/* MCP Presets & Status */}
      <div className="card s-94732e4d" data-tint="blue" data-testid="bridge-mcp-card">
        <div className="s-f120801a">
          <span className="u-info s-7d3394a8">
            <span>⚡</span> Card MCP Presets
          </span>
          <span className="u-muted s-4355508a">JSON-RPC Stdio</span>
        </div>
        <small className="u-muted s-a1145300">
          Exposes 2-way tools: read card, update stages, log check-in, and card chat.
        </small>
        <div className="s-8ee8c0b0">
          <div className="s-f120801a">
            <span className="u-sec s-a1145300">OpenClaw MCP</span>
            {mcp?.openclawRegistered ? (
              <span className={pillClass(true, true)}>● Registered</span>
            ) : (
              <button type="button" disabled={busy} className="btn btn-secondary btn-sm s-c9a73d65" onClick={() => void registerMcp('openclaw')}>
                Register in OpenClaw
              </button>
            )}
          </div>
          <div className="s-f120801a">
            <span className="u-sec s-a1145300">Hermes MCP</span>
            {mcp?.hermesRegistered ? (
              <span className={pillClass(true, true)}>● Registered</span>
            ) : (
              <button type="button" disabled={busy} className="btn btn-secondary btn-sm s-c9a73d65" onClick={() => void registerMcp('hermes')}>
                Register in Hermes
              </button>
            )}
          </div>
        </div>
        <div className="u-wash-info u-info s-554e5771">
          <span>Target Profile:</span>
          <b>{person?.name ?? 'Ashutosh'} ({person?.id ?? 'vp-person-ashutosh'})</b>
        </div>
        <div className="s-10314da3">
          <button type="button" className="btn btn-secondary btn-sm s-fa46f332" onClick={copyConfig} title={mcpCmd}>
            {copied ? `✓ Copied MCP Command for ${person?.name ?? 'Profile'}!` : `📋 Copy MCP Command (${person?.name ?? 'Profile'})`}
          </button>
        </div>
      </div>

      {/* Synced Context Details */}
      <div className="u-s2 u-bd s-8ace2545">
        <div className="u-sec s-d8d01ba8">
          📋 Context Shared with Agents
        </div>
        <div className="u-muted s-3ff78313">
          <span className="u-s1 s-e6ac63d0">🎯 Life Goal</span>
          <span className="u-s1 s-e6ac63d0">📊 5 Stages</span>
          <span className="u-s1 s-e6ac63d0">👤 About & Story</span>
          <span className="u-s1 s-e6ac63d0">💼 {s?.ways ?? 8} Ways</span>
          <span className="u-s1 s-e6ac63d0">✅ {s?.checkins ?? 0} Check-ins</span>
          <span className="u-s1 s-e6ac63d0">🌐 HTTP API (:47321)</span>
        </div>
      </div>
    </div>
  )
}
