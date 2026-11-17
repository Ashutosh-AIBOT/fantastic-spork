import { refuse, wrapCardReply } from './reply'
import type { ActionRunner } from './types'

/** Pull fresh messages for the card right now. */
export const triggerScrape: ActionRunner = async (action, ctx) => {
  const { projectId, chatService, syncEngine } = ctx
  if (!syncEngine) return refuse(action, 'Sync engine is unavailable.')
  try {
    const snapshot = await syncEngine.syncProject(projectId)
    const count = snapshot?.newMessageCount ?? 0
    if (chatService) chatService.invalidateActivityCache(projectId)
    return wrapCardReply({
      handled: true, action, ok: true, cardType: 'scrape_trigger', cardData: { newMessagesCount: count },
      replyMarkdown: [
        `🕷️ **On-Demand Scrape Completed**`, '',
        count > 0
          ? `Captured **${count} new message(s)** across monitored channels. Dashboard analytics, cards, and activity charts have been updated!`
          : `All channels are up to date. Zero new messages found since last sync.`
      ].join('\n')
    })
  } catch (err) {
    return refuse(action, `Scrape encountered an error: ${err instanceof Error ? err.message : String(err)}`)
  }
}
