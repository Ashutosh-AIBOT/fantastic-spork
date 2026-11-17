import { suiteAccent, suiteIcon, suiteName, suiteShortName } from '../../../../shared/suites'
import { isPowerOn, type CardPowers } from '../../../../shared/powers'

export interface PlatformMention {
  id: string
  plat: 'slack' | 'whatsapp' | 'teams'
  label: string
  sublabel: string
  badge: string
  color: string
  icon: string
}

const mention = (plat: PlatformMention['plat'], what: string): PlatformMention => ({
  id: `platform-${plat}`,
  plat,
  label: `@${plat}`,
  sublabel: `${suiteName(plat)} Platform · Dispatch across ${suiteShortName(plat)} ${what}`,
  badge: plat.toUpperCase(),
  color: suiteAccent(plat),
  icon: suiteIcon(plat)
})

/** The platform names `@` offers at the top of the composer. */
export const PLATFORM_MENTIONS: PlatformMention[] = [
  mention('slack', 'channels & DMs'),
  mention('whatsapp', 'chats & groups'),
  mention('teams', 'channels & chats')
]

/** Only platforms whose power is on are offered. A card without a powers record (older cards) offers all of them. */
export const visiblePlatformMentions = (powers: CardPowers | undefined): PlatformMention[] =>
  PLATFORM_MENTIONS.filter((p) => isPowerOn(powers, p.plat))

/** Whether an account of this platform may be offered after `@`. */
export const platformAllowed = (powers: CardPowers | undefined, platform: string | undefined): boolean =>
  isPowerOn(powers, (platform || 'slack').toLowerCase())
