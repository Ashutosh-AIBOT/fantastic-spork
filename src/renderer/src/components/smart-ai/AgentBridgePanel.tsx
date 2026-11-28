import React from 'react'
import type { CardLevelId } from '../../../../shared/card-levels'
import type { AgentScope } from '../../../../shared/contracts/collections'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { slugOfCard } from '../../../../shared/profile-home'
import { personBySlug } from '../../../../voidsplan'
import { useAgentBridge } from './use-agent-bridge'

const cardStyle: React.CSSProperties = {
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  padding: '12px 14px',
  display: 'grid',
  gap: 8,
  marginBottom: 10
}

const pill = (active: boolean, online: boolean): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '2px 8px',
  borderRadius: 99,
  fontSize: 11,
  fontWeight: 600,
  background: active && online ? 'color-mix(in srgb, var(--success) 16%, transparent)' : online ? 'color-mix(in srgb, var(--warning) 16%, transparent)' : 'var(--surface-2)',
  color: active && online ? 'var(--success)' : online ? 'var(--warning)' : 'var(--text-muted)'
})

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
    <div data-testid="agent-bridge-panel" style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <b style={{ fontSize: 13, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>🔗</span> A2A Agent Bridge
        </b>
        <button
          type="button"
          disabled={busy}
          className="btn btn-secondary btn-sm"
          style={{ fontSize: 11, padding: '3px 8px', width: 'auto' }}
          onClick={() => void sync()}
          title="Manually sync full profile context to connected agents"
        >
          {busy ? 'Syncing…' : 'Sync Profile'}
        </button>
      </div>

      <small style={{ color: 'var(--text-muted)', fontSize: 11, lineHeight: 1.4 }}>
        Connects Xomni & your Card to local open-source agents with scoped context.
      </small>
      {level || entityTitle ? (
        <div data-testid="scoped-mcp-badge" style={{ fontSize: 11, color: 'var(--info)', background: 'color-mix(in srgb, var(--info) 12%, transparent)', border: '1px solid color-mix(in srgb, var(--info) 30%, var(--border))', borderRadius: 7, padding: '5px 8px' }}>
          🔒 Scoped MCP Access: <b>{level ?? 'Card'}</b>{entityTitle ? ` · ${entityTitle}` : ''}
        </div>
      ) : null}

      {/* Hermes */}
      <div style={cardStyle} data-testid="bridge-hermes-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>Hermes Agent</span>
          <span style={pill(Boolean(h?.connected), Boolean(h?.online))}>
            {hConnected ? '● Connected' : h?.online ? '○ Available (:9119)' : '○ Offline'}
          </span>
        </div>
        <small style={{ color: 'var(--text-muted)', fontSize: 11 }}>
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
      <div style={cardStyle} data-testid="bridge-openclaw-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>OpenClaw Gateway</span>
          <span style={pill(Boolean(o?.connected), Boolean(o?.online))}>
            {oConnected ? '● Connected' : o?.online ? '○ Available (:18789)' : '○ Offline'}
          </span>
        </div>
        <small style={{ color: 'var(--text-muted)', fontSize: 11 }}>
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
      <div className="card" data-tint="blue" style={{ padding: '12px 14px', display: 'grid', gap: 8, marginBottom: 10, borderRadius: 10 }} data-testid="bridge-mcp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--info)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>⚡</span> Card MCP Presets
          </span>
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>JSON-RPC Stdio</span>
        </div>
        <small style={{ color: 'var(--text-muted)', fontSize: 11 }}>
          Exposes 2-way tools: read card, update stages, log check-in, and card chat.
        </small>
        <div style={{ display: 'grid', gap: 6, marginTop: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>OpenClaw MCP</span>
            {mcp?.openclawRegistered ? (
              <span style={pill(true, true)}>● Registered</span>
            ) : (
              <button type="button" disabled={busy} className="btn btn-secondary btn-sm" style={{ fontSize: 10, padding: '2px 8px', height: 24, width: 'auto' }} onClick={() => void registerMcp('openclaw')}>
                Register in OpenClaw
              </button>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Hermes MCP</span>
            {mcp?.hermesRegistered ? (
              <span style={pill(true, true)}>● Registered</span>
            ) : (
              <button type="button" disabled={busy} className="btn btn-secondary btn-sm" style={{ fontSize: 10, padding: '2px 8px', height: 24, width: 'auto' }} onClick={() => void registerMcp('hermes')}>
                Register in Hermes
              </button>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, background: 'color-mix(in srgb, var(--info) 12%, transparent)', padding: '3px 8px', borderRadius: 4, color: 'var(--info)' }}>
          <span>Target Profile:</span>
          <b>{person?.name ?? 'Ashutosh'} ({person?.id ?? 'vp-person-ashutosh'})</b>
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
          <button type="button" className="btn btn-secondary btn-sm" style={{ fontSize: 10, padding: '3px 8px', height: 26, width: '100%' }} onClick={copyConfig} title={mcpCmd}>
            {copied ? `✓ Copied MCP Command for ${person?.name ?? 'Profile'}!` : `📋 Copy MCP Command (${person?.name ?? 'Profile'})`}
          </button>
        </div>
      </div>

      {/* Synced Context Details */}
      <div style={{ background: 'var(--surface-2)', borderRadius: 8, padding: '8px 10px', border: '1px solid var(--border)' }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
          📋 Context Shared with Agents
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, fontSize: 10, color: 'var(--text-muted)' }}>
          <span style={{ background: 'var(--surface-1)', padding: '2px 6px', borderRadius: 4 }}>🎯 Life Goal</span>
          <span style={{ background: 'var(--surface-1)', padding: '2px 6px', borderRadius: 4 }}>📊 5 Stages</span>
          <span style={{ background: 'var(--surface-1)', padding: '2px 6px', borderRadius: 4 }}>👤 About & Story</span>
          <span style={{ background: 'var(--surface-1)', padding: '2px 6px', borderRadius: 4 }}>💼 {s?.ways ?? 8} Ways</span>
          <span style={{ background: 'var(--surface-1)', padding: '2px 6px', borderRadius: 4 }}>✅ {s?.checkins ?? 0} Check-ins</span>
          <span style={{ background: 'var(--surface-1)', padding: '2px 6px', borderRadius: 4 }}>🌐 HTTP API (:47321)</span>
        </div>
      </div>
    </div>
  )
}
