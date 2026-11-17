import { HELP_SECTIONS, helpTitle } from './help-text'
import { wrapCardReply } from './reply'
import type { ActionRunner } from './types'

/** The cheatsheet, with live counts of this card's accounts, channels and permissions. */
export const showHelp: ActionRunner = async (action, ctx) => {
  const activeSources = (ctx.project.sources ?? []).filter((s) => s.enabled !== false && s.role !== 'ours')
  const allChannels = activeSources.flatMap((s) => s.channels ?? [])
  const autoReplyCount = allChannels.filter((c) => c.autoReply || (c.autoReplyPolicy && c.autoReplyPolicy !== 'disabled')).length
  const writeCount = allChannels.filter((c) => c.agentWrite).length
  const status = `*Active Status: ${activeSources.length} connected account(s) · ${allChannels.length} channel(s) monitored · ${writeCount} write-authorized · ${autoReplyCount} auto-reply enabled.*`
  return wrapCardReply({
    handled: true, action, ok: true, cardType: 'help_cheatsheet',
    cardData: {
      platform: action.platform,
      connectedSources: activeSources.map((s) => ({ id: s.id, platform: s.platform, name: s.workspaceName })),
      channelCount: allChannels.length, writeCount, autoReplyCount
    },
    replyMarkdown: [helpTitle(action.platform), '', ...HELP_SECTIONS, status].join('\n')
  })
}
