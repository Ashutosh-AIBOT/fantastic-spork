import React from 'react'
import { SlackChatTab } from '../../../../suites-collection/full-control/slack/renderer'
import { CardLiveSlackEmbed } from '../../../../suites-collection/full-control/slack/renderer'
import PlatformSplitContainer from '../PlatformSplitContainer'
import { resolveControlSource } from '../../../../renderer/src/layout/platform-control'
import { channelIdOf, connectorOfSelection, isChannelId, slackSourceOf } from '../workspace-nav'

import type { ContentData } from './use-workspace-content'

/** Picks what the centre shows for the current selection. */


export function slackMessagesBody(d: ContentData): React.ReactNode {
  const { summary, project, nav, channels, onOpenSettings, onSelect, chatDraft, onConsumeChatDraft, identity, sel, targetProfile, slackViewMode, setSlackViewMode, cardAuthenticated, channelPickerSourceId, setControlSource, splitMode, splitRatio, setSplitRatio, effectiveSlackTeamId, primarySource } = d
  let body: React.ReactNode
    const source = slackSourceOf(nav) === 'team' ? 'ours' : 'client'
    const listed = channels[connectorOfSelection(sel) === 'team' ? 'team' : 'client']
    const isWholeWorkspace = sel === 's:team' || sel === 's:client' || !isChannelId(sel)

    if (isWholeWorkspace && slackViewMode === 'live' && (cardAuthenticated === true || effectiveSlackTeamId || project.teamId || channels.teamConnected)) {
      const embedNode = (
        <CardLiveSlackEmbed
          projectId={project.id}
          appId="slack"
          profileId={targetProfile?.id}
          hidden={Boolean(channelPickerSourceId) || splitMode === 'agent'}
          teamId={
            effectiveSlackTeamId ||
            (project.teamId &&
            !project.teamId.startsWith('team-') &&
            !project.teamId.startsWith('pending-') &&
            project.teamId !== 'team'
              ? project.teamId
              : undefined)
          }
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
    } else {
      body = (
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
          {isWholeWorkspace && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              padding: '4px 14px',
              background: 'rgba(255, 255, 255, 0.02)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.06)'
            }}>
              <div style={{ display: 'flex', background: 'rgba(0,0,0,0.3)', borderRadius: 6, padding: 2 }}>
                <button
                  type="button"
                  onClick={() => setSlackViewMode('live')}
                  style={{
                    padding: '3px 8px',
                    fontSize: 11,
                    fontWeight: 600,
                    border: 'none',
                    borderRadius: 4,
                    background: 'transparent',
                    color: '#fff',
                    cursor: 'pointer'
                  }}
                >
                  Live Embed
                </button>
                <button
                  type="button"
                  onClick={() => setSlackViewMode('messages')}
                  style={{
                    padding: '3px 8px',
                    fontSize: 11,
                    fontWeight: 600,
                    border: 'none',
                    borderRadius: 4,
                    background: 'var(--accent)',
                    color: '#fff',
                    cursor: 'pointer'
                  }}
                >
                  Messages
                </button>
              </div>
            </div>
          )}
          <div style={{ flex: 1, minHeight: 0 }}>
            <SlackChatTab
              key={`${source}:${sel ?? 'all'}`}
              projectId={summary.projectId}
              source={source}
              lockedChannel={
                sel && isChannelId(sel)
                  ? (() => {
                      const id = channelIdOf(sel)
                      const entry = listed?.entries.find((ch) => ch.id === id)
                      const watched = identity.channels.find((c) => c.channelId === id)
                      return { id, name: entry?.name ?? watched?.channelName ?? id }
                    })()
                  : null
              }
            />
          </div>
        </div>
      )
    }
  return body
}
