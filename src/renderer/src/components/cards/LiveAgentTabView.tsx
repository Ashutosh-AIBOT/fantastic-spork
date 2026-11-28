import React, { useState } from 'react'
import { HERMES_ITEM, OPENCLAW_ITEM, PAPERCLIP_ITEM } from '../../../../shared/base-app-presets'
import { CardLiveWebEmbed } from '../../../../cards-collection/freelancer/renderer'

const AGENT_PRESETS = {
  hermes: HERMES_ITEM,
  paperclip: PAPERCLIP_ITEM,
  openclaw: OPENCLAW_ITEM
} as const

export type LiveAgentKind = keyof typeof AGENT_PRESETS

/** Renders the real live Hermes (9119), Paperclip (3100), or OpenClaw (18789) web UI in an isolated Electron WebContentsView (same engine as Profile Home L11 and Project Cards L12). */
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
  const [reloadKey, setReloadKey] = useState(0)

  const handleReload = (): void => {
    if (window.api?.profiles?.reloadCardEmbed) {
      void window.api.profiles.reloadCardEmbed()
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
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface-1)',
          fontSize: 12.5
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span>{preset.icon}</span>
          <strong style={{ color: 'var(--text)' }}>{preset.name}</strong>
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <span style={{ color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {entityName}
          </span>
          <code style={{ fontSize: 11, color: 'var(--info)', background: 'color-mix(in srgb, var(--info) 12%, transparent)', padding: '2px 7px', borderRadius: 6 }}>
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
            border: '1px solid var(--border-strong)',
            background: 'var(--surface-2)',
            color: 'var(--text)',
            fontSize: 12,
            cursor: 'pointer'
          }}
        >
          ↻ Reload
        </button>
      </div>

      <div style={{ flex: '1 1 0%', minHeight: 0, position: 'relative', display: 'flex' }}>
        <CardLiveWebEmbed
          key={`${agent}:${cardId}:${reloadKey}`}
          projectId={cardId}
          profileId="default"
          linkId={agent}
          url={preset.url ?? ''}
        />
      </div>
    </section>
  )
}
