import React from 'react'
import { CardLiveSlackEmbed } from '../../../../suites-collection/full-control/slack/renderer'
import PlatformSplitContainer from '../PlatformSplitContainer'
import { resolveControlSource } from '../../../../renderer/src/layout/platform-control'

import type { ContentData } from './use-workspace-content'

/** Picks what the centre shows for the current selection. */


export function slackGlobalBody(d: ContentData): React.ReactNode {
  const { summary, project, onOpenSettings, onSelect, chatDraft, onConsumeChatDraft, identity, sel, channelPickerSourceId, setControlSource, splitMode, splitRatio, setSplitRatio, effectiveSlackTeamId, primarySource } = d
  if (!sel) return null
  let body: React.ReactNode
    // Global workspace selected: mount real live Slack WebContentsView inside this card
    const [, pId, tId] = sel.split(':')

    const embedNode = (
      <CardLiveSlackEmbed
        key={`global-embed:${pId}:${tId}`}
        profileId={pId}
        teamId={tId}
        appId="slack"
        hidden={Boolean(channelPickerSourceId) || splitMode === 'agent'}
      />
    )
    body = (
      <PlatformSplitContainer
        appId="slack"
        embedNode={embedNode}
        splitMode={splitMode}
        splitRatio={splitRatio}
        onSplitRatioChange={setSplitRatio}
        project={project}
        summary={summary}
        identity={identity}
        chatDraft={chatDraft}
        onConsumeChatDraft={onConsumeChatDraft}
        onOpenSettings={onOpenSettings}
        onOpenControl={(sid) => {
          const src = resolveControlSource(project.sources, sid, 'slack') ?? primarySource
          if (src) setControlSource(src)
          else onOpenSettings()
        }}
        onSelect={onSelect}
        primarySource={primarySource}
        effectiveSlackTeamId={effectiveSlackTeamId}
      />
    )
  return body
}
