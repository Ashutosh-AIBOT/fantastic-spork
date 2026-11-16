/** How a switched-on power is doing. "Not added" is the absence of an entry, or enabled: false. */
export type PowerStatus = 'added' | 'connecting' | 'connected' | 'degraded' | 'error'

export interface PowerEntry {
  enabled: boolean
  addedAt: string
  status: PowerStatus
  /** Why the status is degraded or error, in plain words. */
  reason?: string
}

/** Powers of one project card, keyed by suite id (`slack`, `teams`, `whatsapp`, `agentwork`, ...). */
export type CardPowers = Record<string, PowerEntry>

export type PowerState = 'not-added' | PowerStatus
