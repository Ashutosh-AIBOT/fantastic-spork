export interface AllowedWebCard {
  key: string
  scope: string
  id: string
  label: string
  cardId?: string
  addedAt: number
}

export interface WebCompanionStatus {
  port: number
  url: string
  running: boolean
  allowedCards: AllowedWebCard[]
}

export const WebCompanionChannels = {
  Status: 'web-companion:status',
  ToggleCard: 'web-companion:toggle-card',
  SetPort: 'web-companion:set-port',
  SyncEvent: 'web-companion:sync'
} as const
