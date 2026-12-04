import React, { useState } from 'react'
import type { CardLevelId } from '../../../../shared/card-levels'
import type { AgentScope } from '../../../../shared/contracts/collections'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { isProfileHomeId, slugOfCard } from '../../../../shared/profile-home'
import { personBySlug } from '../../../../voidsplan'
import { useAgentBridge } from './use-agent-bridge'

const cardBox: React.CSSProperties = { background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 9, display: 'flex', flexDirection: 'column', gap: 6 }
const pillBtn: React.CSSProperties = { fontSize: 10.5, padding: '3px 9px', borderRadius: 999, border: '1px solid var(--border-strong)', background: 'rgba(255,255,255,0.06)', color: 'var(--text)', cursor: 'pointer', fontWeight: 500, whiteSpace: 'nowrap' }
const statusPill = (active: boolean, online: boolean): React.CSSProperties => ({
  fontSize: 10,
  padding: '2px 7px',
  borderRadius: 999,
  fontWeight: 600,
  background: active && online ? 'rgba(34,197,94,0.16)' : online ? 'rgba(245,158,11,0.16)' : 'rgba(255,255,255,0.06)',
  color: active && online ? '#86efac' : online ? '#fcd34d' : 'var(--text-muted)'
})

export function AgentBridgePanel({
  project,
  level,
  scope: _scope,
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
  const [open, setOpen] = useState(true)
  const [copied, setCopied] = React.useState(false)

  const h = status?.hermes; const o = status?.openclaw; const s = status?.syncedItems; const mcp = status?.mcp
  const hConnected = Boolean(h?.connected && h?.online)
  const oConnected = Boolean(o?.connected && o?.online)
  const cardId = project?.id ?? entityId
  const scopedCardId = cardId && !isProfileHomeId(cardId) ? cardId : undefined
  const personArg = person?.id ? ` ${person.id}` : ''
  const cardFlag = cardId ? ` --card ${cardId}` : ''
  const mcpCmd = `node ${mcp?.scriptPath || '/home/creator/Desktop/NewUniverse/Cosmic-Browser/scripts/cosmic-card-mcp.mjs'}${personArg}${cardFlag}`

  const copyConfig = (): void => {
    void navigator.clipboard.writeText(mcpCmd).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })
  }

  return (
    <div data-testid="agent-bridge-panel" style={{ border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 10, marginBottom: 10, background: 'rgba(255,255,255,0.025)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <button type="button" onClick={() => setOpen((v) => !v)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', border: 'none', color: 'var(--text)', cursor: 'pointer', padding: '2px 0', fontSize: 12, fontWeight: 600 }}>
          <span>🔗 A2A Agent Bridge</span>
          <span className="u-muted">{open ? '▾' : '▸'}</span>
        </button>
        <div style={{ display: 'inline-flex', gap: 4 }}>
          <button type="button" style={pillBtn} onClick={copyConfig} title="Copy MCP command for this card" data-testid="right-copy-mcp-btn">{copied ? '✓ Copied' : '📋 MCP'}</button>
          <button type="button" disabled={busy} style={pillBtn} onClick={() => void sync()} title="Sync full profile context to connected agents">{busy ? 'Syncing…' : 'Sync'}</button>
        </div>
      </div>

      {open ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
          {level || entityTitle ? (
            <div data-testid="scoped-mcp-badge" style={{ fontSize: 10.5, padding: '4px 8px', borderRadius: 8, background: 'rgba(127,174,219,0.12)', border: '1px solid rgba(127,174,219,0.3)', color: '#93c5fd' }}>
              🔒 Scoped MCP: <b>{level ?? 'Card'}</b>{entityTitle ? ` · ${entityTitle}` : ''}
            </div>
          ) : null}

          <div style={cardBox} data-testid="bridge-hermes-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Hermes Agent</span>
              <span style={statusPill(Boolean(h?.connected), Boolean(h?.online))}>{hConnected ? '● Connected' : h?.online ? '○ Available' : '○ Offline'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <small className="u-muted" style={{ fontSize: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>~/.hermes/USER.md</small>
              <button type="button" disabled={busy || !h?.online} style={pillBtn} onClick={() => void toggle('hermes', !h?.connected)}>{h?.connected ? 'Disconnect' : 'Connect'}</button>
            </div>
          </div>

          <div style={cardBox} data-testid="bridge-openclaw-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>OpenClaw Gateway</span>
              <span style={statusPill(Boolean(o?.connected), Boolean(o?.online))}>{oConnected ? '● Connected' : o?.online ? '○ Available' : '○ Offline'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <small className="u-muted" style={{ fontSize: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>~/.openclaw/workspace/USER.md</small>
              <button type="button" disabled={busy || !o?.online} style={pillBtn} onClick={() => void toggle('openclaw', !o?.connected)}>{o?.connected ? 'Disconnect' : 'Connect'}</button>
            </div>
          </div>

          <div style={cardBox} data-testid="bridge-mcp-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: '#93c5fd' }}>⚡ Card MCP Presets</span>
              <span className="u-muted" style={{ fontSize: 10 }}>Stdio</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10.5 }}>
              <span className="u-muted">OpenClaw MCP</span>
              {mcp?.openclawRegistered ? <span style={statusPill(true, true)}>● Registered</span> : <button type="button" disabled={busy} style={pillBtn} onClick={() => void registerMcp('openclaw', person?.id, scopedCardId)}>Register</button>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10.5 }}>
              <span className="u-muted">Hermes MCP</span>
              {mcp?.hermesRegistered ? <span style={statusPill(true, true)}>● Registered</span> : <button type="button" disabled={busy} style={pillBtn} onClick={() => void registerMcp('hermes', person?.id, scopedCardId)}>Register</button>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10.5 }}>
              <span className="u-muted">OpenCode MCP</span>
              {mcp?.opencodeRegistered ? <span style={statusPill(true, true)}>● Registered</span> : <button type="button" disabled={busy} style={pillBtn} onClick={() => void registerMcp('opencode', person?.id, scopedCardId)}>Register</button>}
            </div>
            <div style={{ fontSize: 10, padding: '3px 7px', borderRadius: 6, background: 'rgba(127,174,219,0.1)', color: '#93c5fd', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
              <span>Target:</span><b>{person?.name ?? 'Ashutosh'} ({person?.id ?? 'vp-person-ashutosh'})</b>
            </div>
            <button type="button" style={{ ...pillBtn, width: '100%', textAlign: 'center', padding: '4px 9px' }} onClick={copyConfig} title={mcpCmd}>
              {copied ? `✓ Copied MCP Command` : `📋 Copy MCP Command (${person?.name ?? 'Profile'})`}
            </button>
          </div>

          <div style={cardBox}>
            <span style={{ fontSize: 11, fontWeight: 600 }}>📋 Shared Context</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, fontSize: 10 }}>
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(255,255,255,0.05)' }}>🎯 Life Goal</span>
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(255,255,255,0.05)' }}>📊 5 Stages</span>
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(255,255,255,0.05)' }}>👤 About</span>
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(255,255,255,0.05)' }}>💼 {s?.ways ?? 8} Ways</span>
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(255,255,255,0.05)' }}>✅ {s?.checkins ?? 0} Check-ins</span>
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(255,255,255,0.05)' }}>🌐 :47321</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
