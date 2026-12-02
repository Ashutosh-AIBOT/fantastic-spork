import React, { useState } from 'react'
import { CODE_SERVER_ITEM, HERMES_ITEM, OPENCLAW_ITEM, OPENFANG_ITEM, PAPERCLIP_ITEM } from '../../../../shared/base-app-presets'
import { CardLiveWebEmbed } from '../../../../cards-collection/freelancer/renderer'

const AGENT_PRESETS = {
  hermes: HERMES_ITEM,
  paperclip: PAPERCLIP_ITEM,
  openclaw: OPENCLAW_ITEM,
  openfang: OPENFANG_ITEM,
  'code-server': CODE_SERVER_ITEM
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
      className="ws-content is-bare s-9f817f7e"
      data-testid={`live-agent-tab-${agent}`}
    >
      <div
        className="u-bb u-s1 s-a8dc7fb4"
      >
        <div className="s-9b92d268">
          <span>{preset.icon}</span>
          <strong className="u-text">{preset.name}</strong>
          <span className="u-muted">·</span>
          <span className="u-muted s-1f48e7a1">
            {entityName}
          </span>
          <code className="u-info u-wash-info s-601b8191">
            {preset.url}
          </code>
        </div>
        <button
          type="button"
          data-testid={`live-agent-reload-${agent}`}
          onClick={handleReload}
          className="u-bd-strong u-s2 u-text s-ceeae8b2"
        >
          ↻ Reload
        </button>
      </div>

      <div className="s-5578aba9">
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
