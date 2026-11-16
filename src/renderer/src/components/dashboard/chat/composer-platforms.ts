import { isPowerOn, type CardPowers } from '../../../../../shared/powers'

export interface PlatformMention {
  id: string
  plat: 'slack' | 'whatsapp' | 'teams'
  label: string
  sublabel: string
  badge: string
  color: string
  icon: string
}

/** The platform names `@` offers at the top of the composer. */
export const PLATFORM_MENTIONS: PlatformMention[] = [
  { id: 'platform-slack', plat: 'slack', label: '@slack', sublabel: 'Slack Platform · Dispatch across Slack channels & DMs', badge: 'SLACK', color: '#a855f7', icon: '⚡' },
  { id: 'platform-whatsapp', plat: 'whatsapp', label: '@whatsapp', sublabel: 'WhatsApp Platform · Dispatch across WhatsApp chats & groups', badge: 'WHATSAPP', color: '#22c55e', icon: '📱' },
  { id: 'platform-teams', plat: 'teams', label: '@teams', sublabel: 'Microsoft Teams Platform · Dispatch across Teams channels & chats', badge: 'TEAMS', color: '#3b82f6', icon: '👥' }
]

/** Only platforms whose power is on are offered. A card without a powers record (older cards) offers all of them. */
export const visiblePlatformMentions = (powers: CardPowers | undefined): PlatformMention[] =>
  PLATFORM_MENTIONS.filter((p) => isPowerOn(powers, p.plat))

/** Whether an account of this platform may be offered after `@`. */
export const platformAllowed = (powers: CardPowers | undefined, platform: string | undefined): boolean =>
  isPowerOn(powers, (platform || 'slack').toLowerCase())
