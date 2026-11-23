import { session as electronSession } from 'electron'
import { APP_IDS, DEFAULT_APP_ID } from '../../shared/types'
import { log } from '../logging'
import { partitionOfCardTab } from './card-session-registry'
import { isGoogleCookieDomain, syncGoogleCookiesBetween, watchPartitionForGoogleAuthUpdates } from './google-session-sync'
import { partitionForCard, partitionForProfile } from './session-partition'

export interface CardRef { id: string; profileId?: string }

/** The one web session of a card, shared by every website tab in it (default tabs, tabs added to the card, New Tab). */
export const partitionForCardWeb = (cardId: string): string => partitionOfCardTab(cardId, 'web')

/** Every session of a card that must hold the profile's Google login: the web session and the Slack, Teams and WhatsApp sessions. A suite's power plays no part. */
export const cardSessions = (cardId: string): string[] => [partitionForCardWeb(cardId), ...APP_IDS.map((a) => partitionForCard(cardId, a))]

/** The profile sessions its Google login may live in: Slack first, then Teams and WhatsApp. */
export const profileSessions = (profileId: string): string[] => [DEFAULT_APP_ID, ...APP_IDS.filter((a) => a !== DEFAULT_APP_ID)].map((a) => partitionForProfile(profileId, a))

/** The profile session that actually holds a Google login (the first that has Google cookies), or the Slack one when none has. */
export async function googleSourceOf(profileId: string): Promise<string> {
  const all = profileSessions(profileId)
  for (const p of all) if ((await electronSession.fromPartition(p).cookies.get({})).some((c) => isGoogleCookieDomain(c.domain ?? ''))) return p
  return all[0]
}

/** Copy the profile's Google login into the card's web session (and, with `all`, its platform sessions). Waits, so a page loaded after this already has it. Returns how many cookies changed. */
export async function seedCard(profileId: string, cardId: string, all = true): Promise<number> {
  if (!profileId || !cardId) return 0
  const src = await googleSourceOf(profileId)
  let n = 0
  for (const dst of all ? cardSessions(cardId) : [partitionForCardWeb(cardId)]) n += await syncGoogleCookiesBetween(src, dst)
  return n
}

/** How many Google accounts Google itself says a session is signed in to (null when it cannot be asked). Only the count is returned, never names or emails. */
export async function googleAccountsIn(partition: string): Promise<number | null> {
  try {
    const res = await electronSession.fromPartition(partition).fetch('https://accounts.google.com/ListAccounts?gpsia=1&source=ChromiumBrowser&json=standard')
    const list = JSON.parse((await res.text()).trim()) as unknown[]
    return Array.isArray(list[1]) ? list[1].length : null
  } catch { return null }
}

/**
 * Keeps every card's sessions in step with its profile. At start each card is seeded; after that, when a profile's Google cookies change its cards are seeded again,
 * and when a Google login is made or refreshed inside a card's web session it flows back to the profile. Copying only changes what differs, so the two directions settle.
 * New cards are picked up every minute. Returns a stop function.
 */
export function startCardSessionSync(listCards: () => Promise<CardRef[]>, everyMs = 60_000): () => void {
  const watchedProfiles = new Map<string, () => void>(); const watchedCards = new Map<string, () => void>()
  const cardsOf = async (profileId: string): Promise<CardRef[]> => (await listCards()).filter((c) => c.profileId === profileId)
  const attach = async (): Promise<void> => {
    for (const card of await listCards()) {
      if (!card.profileId) continue
      if (!watchedCards.has(card.id)) {
        const first = await seedCard(card.profileId, card.id)
        // a Google login made in ANY session of the card (web tab, Slack, Teams, WhatsApp) flows to the profile, which then seeds every other card (and so every Google tab of every card)
        const offs = cardSessions(card.id).map((part) => watchPartitionForGoogleAuthUpdates(part, () => { void googleSourceOf(card.profileId!).then((src) => src === part ? 0 : syncGoogleCookiesBetween(part, src)).catch(() => undefined) }))
        watchedCards.set(card.id, () => offs.forEach((off) => off()))
        if (first > 0) log.info('card web session ready', { cardId: card.id, seeded: first, googleAccounts: await googleAccountsIn(partitionForCardWeb(card.id)) })
      }
      if (!watchedProfiles.has(card.profileId)) {
        const profileId = card.profileId
        const offs = profileSessions(profileId).map((p) => watchPartitionForGoogleAuthUpdates(p, () => { void cardsOf(profileId).then((cs) => Promise.all(cs.map((c) => seedCard(profileId, c.id)))).catch(() => undefined) }))
        watchedProfiles.set(profileId, () => offs.forEach((off) => off()))
      }
    }
  }
  const run = (): void => { void attach().catch((err) => log.warn('card session sync failed', { error: String(err) })) }
  run(); const timer = setInterval(run, everyMs)
  return () => { clearInterval(timer); for (const off of [...watchedProfiles.values(), ...watchedCards.values()]) off() }
}
