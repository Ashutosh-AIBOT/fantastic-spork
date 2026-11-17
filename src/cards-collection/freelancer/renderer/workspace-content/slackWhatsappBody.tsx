import React from 'react'
import { CardLiveSlackEmbed } from '../../../../suites-collection/full-control/slack/renderer'
import PlatformSplitContainer from '../PlatformSplitContainer'
import { resolveControlSource } from '../../../../renderer/src/layout/platform-control'

import type { ContentData } from './use-workspace-content'

/** Picks what the centre shows for the current selection. */


export function slackWhatsappBody(d: ContentData): React.ReactNode {
  const { summary, project, onOpenSettings, onSelect, chatDraft, onConsumeChatDraft, identity, targetProfile, channelPickerSourceId, controlSource, setControlSource, splitMode, splitRatio, setSplitRatio, primarySource } = d
  let body: React.ReactNode
    const embedNode = (
      <CardLiveSlackEmbed
        key={`live-embed-whatsapp-${project.id}`}
        appId="whatsapp"
        projectId={project.id}
        profileId={targetProfile?.id}
        hidden={Boolean(channelPickerSourceId) || Boolean(controlSource) || splitMode === 'agent'}
      />
    )
    body = (
      <PlatformSplitContainer
        appId="whatsapp"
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
        onOpenControl={(sid) => setControlSource(resolveControlSource(project.sources, sid, 'whatsapp') ?? primarySource)}
        onSelect={onSelect}
        primarySource={primarySource}
        backgroundColor="#111b21"
      />
    )
  return body
}
