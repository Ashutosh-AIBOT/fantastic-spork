import React, { useRef, useState } from 'react'
import { HERMES_ITEM, OPENCLAW_ITEM, PAPERCLIP_ITEM } from '../../../../shared/base-app-presets'

const AGENT_PRESETS = {
  hermes: HERMES_ITEM,
  paperclip: PAPERCLIP_ITEM,
  openclaw: OPENCLAW_ITEM
} as const

export type LiveAgentKind = keyof typeof AGENT_PRESETS

/** Renders the real live Hermes (9119), Paperclip (3100), or OpenClaw (18789) web UI in an isolated Electron webview tab. */
export function LiveAgentTabView({
  agent,
  cardId,
  entityName
}: {
  agent: LiveAgentKind
  cardId: string
  entityName: string
}): React.JSX.Element {
  const preset = AGENT_PRESETS[agent]
  const webviewRef = useRef<HTMLElement & { reload?: () => void }>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const handleReload = (): void => {
    setLoadError(null)
    if (webviewRef.current && typeof webviewRef.current.reload === 'function') {
      webviewRef.current.reload()
    } else {
      setReloadKey((k) => k + 1)
    }
  }

  return (
    <section
      className="ws-content is-bare"
      data-testid={`live-agent-tab-${agent}`}
      style={{ flex: '1 1 0%', minHeight: 0, display: 'flex', flexDirection: 'column', height: '100%' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '8px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          background: 'rgba(15, 23, 42, 0.85)',
          fontSize: 12.5
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span>{preset.icon}</span>
          <strong style={{ color: '#f8fafc' }}>{preset.name}</strong>
          <span style={{ color: '#64748b' }}>·</span>
          <span style={{ color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {entityName}
          </span>
          <code style={{ fontSize: 11, color: '#38bdf8', background: 'rgba(56,189,248,0.1)', padding: '2px 7px', borderRadius: 6 }}>
            {preset.url}
          </code>
        </div>
        <button
          type="button"
          data-testid={`live-agent-reload-${agent}`}
          onClick={handleReload}
          style={{
            padding: '4px 10px',
            borderRadius: 7,
            border: '1px solid rgba(255,255,255,0.14)',
            background: 'rgba(255,255,255,0.05)',
            color: '#e2e8f0',
            fontSize: 12,
            cursor: 'pointer'
          }}
        >
          ↻ Reload
        </button>
      </div>

      {loadError ? (
        <div
          data-testid={`live-agent-offline-${agent}`}
          style={{
            margin: 18,
            padding: 16,
            borderRadius: 12,
            border: '1px solid rgba(245, 158, 11, 0.35)',
            background: 'rgba(245, 158, 11, 0.08)',
            color: '#fde68a',
            fontSize: 13,
            display: 'grid',
            gap: 6
          }}
        >
          <strong>{preset.icon} {preset.name} is not reachable at {preset.url}</strong>
          <span style={{ color: '#cbd5e1', fontSize: 12 }}>
            Start your local {preset.name} service on port {new URL(preset.url ?? 'http://127.0.0.1/').port} and click <strong>↻ Reload</strong>. ({loadError})
          </span>
        </div>
      ) : null}

      <div style={{ flex: '1 1 0%', minHeight: 0, position: 'relative', display: 'flex' }}>
        {React.createElement('webview', {
          key: `${agent}:${cardId}:${reloadKey}`,
          ref: webviewRef,
          src: preset.url,
          partition: `persist:card-${cardId}`,
          style: { width: '100%', height: '100%', border: 'none', background: '#0b0f19' },
          onDidFailLoad: (e: { errorDescription?: string }) => {
            setLoadError(e?.errorDescription || 'Connection refused')
          }
        })}
      </div>
    </section>
  )
}
