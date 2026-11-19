import { KEY_LEVEL_LABEL, resolveKeyLevel, type KeyLevel } from '../../../../../shared/keys'

export interface KeyLevelInfo {
  level: Exclude<KeyLevel, 'none'>
  title: string
  /** Masked key (never the key itself), or null when none is set at this level. */
  mask: string | null
}

export interface KeyOverview {
  inUse: KeyLevel
  inUseLabel: string
  /** In priority order: tab, card, global. */
  levels: KeyLevelInfo[]
}

interface Input {
  tabMask: string | null
  /** The card has its own key and is not set to use the global one. */
  cardMask: string | null
  globalMask: string | null
}

/** Which key the agent uses for this tab and what each level holds, for the Agent API key page. */
export function keyOverview({ tabMask, cardMask, globalMask }: Input): KeyOverview {
  const inUse = resolveKeyLevel({ tab: tabMask, card: cardMask, global: globalMask }).level
  return {
    inUse,
    inUseLabel: KEY_LEVEL_LABEL[inUse],
    levels: [
      { level: 'tab', title: 'Tab key (first priority)', mask: tabMask },
      { level: 'card', title: 'Project card key (second)', mask: cardMask },
      { level: 'global', title: 'Global key (last)', mask: globalMask }
    ]
  }
}
