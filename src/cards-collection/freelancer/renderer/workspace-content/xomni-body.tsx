import React from 'react'
import { CardLiveSlackEmbed } from '../../../../suites-collection/full-control/slack/renderer'
import AgentChatPanel from '../AgentChatPanel'
import PlatformSplitContainer from '../PlatformSplitContainer'
import { requestMessageJump } from '../jump-to-message'
import SchedulesPage from '../SchedulesPage'
import { resolveControlSource } from '../../../../renderer/src/layout/platform-control'
import { isSocialChatId, socialSourceIdOf, xomniModeOf, type SelectionId } from '../workspace-nav'
import type { ContentData } from './use-workspace-content'
import type { AppId } from '../../../../shared/types'

/** Picks what the centre shows for the current selection. */

export function xomniBody(d: ContentData): { body: React.ReactNode; bare: boolean } {
  const { summary, project, nav, onOpenSettings, onSelect, chatDraft, onConsumeChatDraft, identity, targetProfile, channelPickerSourceId, controlSource, setControlSource, splitMode, splitRatio, setSplitRatio, effectiveSlackTeamId, primarySource } = d
  let body: React.ReactNode
  let bare = false
    if (xomniModeOf(nav) === 'schedules') {
      body = <SchedulesPage />
      bare = false
    } else {
      bare = true
      if (nav.selection && isSocialChatId(nav.selection)) {
      const sourceId = socialSourceIdOf(nav.selection)
      let targetSource = (project.sources ?? []).find((s) => s.id === sourceId) ?? null
      if (!targetSource && sourceId.startsWith('src-synth-')) {
        const platform = sourceId.includes('teams') ? 'teams' : sourceId.includes('whatsapp') ? 'whatsapp' : 'slack'
        targetSource = {
          id: sourceId,
          kind: 'browser',
          platform,
          profileId: project.profileId,
          workspaceId: platform === 'slack' ? (effectiveSlackTeamId || project.teamId || 'team') : `${platform}-main`,
          workspaceName:
            platform === 'teams'
              ? 'Microsoft Teams'
              : platform === 'whatsapp'
                ? 'WhatsApp'
                : (project.teamName || 'Slack Workspace'),
          channels: [],
          role: 'ours',
          enabled: true,
          status: 'connected',
          backfillDays: 7,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      } else if (!targetSource) {
        const lowerId = sourceId.toLowerCase()
        const platform = lowerId.includes('teams') ? 'teams' : lowerId.includes('whatsapp') ? 'whatsapp' : 'slack'
        const existingForPlatform = (project.sources ?? []).find(
          (s) =>
            (s.platform || 'slack').toLowerCase() === platform &&
            s.enabled !== false &&
            !(s.role === 'ours' && (s.id === 'src-agentwork' || s.workspaceId === 'T_AGENTWORK'))
        )
        if (existingForPlatform) {
          targetSource = existingForPlatform
        } else {
          targetSource = {
            id: sourceId,
            kind: 'browser',
            platform,
            profileId: project.profileId,
            workspaceId: platform === 'slack' ? (effectiveSlackTeamId || project.teamId || 'team') : `${platform}-main`,
            workspaceName:
              platform === 'teams'
                ? 'Microsoft Teams'
                : platform === 'whatsapp'
                  ? 'WhatsApp'
                  : (project.teamName || 'Slack Workspace'),
            channels: [],
            role: 'ours',
            enabled: true,
            status: 'connected',
            backfillDays: 7,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        }
      }
      const socialAppId: AppId =
        (targetSource?.platform as any) === 'teams'
          ? 'teams'
          : (targetSource?.platform as any) === 'whatsapp'
            ? 'whatsapp'
            : 'slack'

      const embedNode = (
        <CardLiveSlackEmbed
          key={`xomni-split-embed-${socialAppId}-${project.id}`}
          appId={socialAppId}
          projectId={project.id}
          profileId={targetProfile?.id}
          teamId={
            socialAppId === 'slack'
              ? (effectiveSlackTeamId ||
                (project.teamId &&
                !project.teamId.startsWith('team-') &&
                !project.teamId.startsWith('pending-') &&
                project.teamId !== 'team'
                  ? project.teamId
                  : undefined))
              : undefined
          }
          hidden={Boolean(channelPickerSourceId) || Boolean(controlSource)}
        />
      )
      body = (
        <PlatformSplitContainer
          appId={socialAppId}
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
          onOpenControl={(sid) => setControlSource(resolveControlSource(project.sources, sid, 'slack') ?? targetSource ?? primarySource)}
          onSelect={onSelect}
          primarySource={primarySource}
          effectiveSlackTeamId={effectiveSlackTeamId}
          targetSocialSource={targetSource}
          backgroundColor={socialAppId === 'whatsapp' ? '#111b21' : undefined}
          isSocialChat={true}
        />
      )
      bare = true
    } else {
      body = (
        <AgentChatPanel
          key={summary.projectId}
          projectName={identity.name}
          projectId={summary.projectId}
          mode={xomniModeOf(nav)}
          sources={project.sources}
          initialQuestion={chatDraft}
          onConsumeInitial={onConsumeChatDraft}
          onOpenSettings={onOpenSettings}
          onOpenControl={() => {
            if (primarySource) setControlSource(primarySource)
          }}
          onOpenSource={(ref) => {
            // Always navigate to the channel; the Slack tab consumes this
            // target and scrolls/flashes when the message is loaded.
            requestMessageJump({
              projectId: summary.projectId,
              source: ref.source,
              channelId: ref.channelId,
              ts: ref.ts
            })
            onSelect(
              `c:${ref.source === 'ours' ? 'team' : 'client'}:${ref.channelId}` as SelectionId
            )
          }}
        />
      )
      bare = true
    }
  }
  return { body, bare }
}
