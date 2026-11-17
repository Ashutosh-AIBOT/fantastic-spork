import { slackGlobalBody } from './slackGlobalBody'
import { slackLinkBody } from './slackLinkBody'
import { slackTeamsBody } from './slackTeamsBody'
import { slackWhatsappBody } from './slackWhatsappBody'
import { slackAuthBody } from './slackAuthBody'
import { slackMessagesBody } from './slackMessagesBody'
import React from 'react'
import { isGlobalWorkspaceId } from '../workspace-nav'

import type { ContentData } from './use-workspace-content'

/** Picks what the centre shows for the current selection. */

export function slackBody(d: ContentData): React.ReactNode {
  const { channels, sel, targetProfile, cardAuthenticated } = d
  let body: React.ReactNode
    if (sel && isGlobalWorkspaceId(sel)) {
      body = slackGlobalBody(d)
    } else if (sel && (sel.startsWith('c:preset:') || sel.startsWith('c:link:') || sel.startsWith('c:custom:'))) {
      body = slackLinkBody(d)
    } else if (sel && sel.startsWith('c:teams')) {
      body = slackTeamsBody(d)
    } else if (sel && sel.startsWith('c:whatsapp')) {
      body = slackWhatsappBody(d)
    } else if (
      cardAuthenticated === false ||
      (cardAuthenticated === null && !channels.teamConnected && targetProfile?.apps?.slack?.sessionStatus === 'not-signed-in')
    ) {
      body = slackAuthBody(d)
    } else {
      body = slackMessagesBody(d)
    }
  return body
}
