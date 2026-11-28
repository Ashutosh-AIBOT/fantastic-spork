export interface CampaignRow {
  id: string
  health: string
  count: number
  reason?: string
  day?: string
}

export interface CollectionReport {
  total: number
  reading: number
  blocked: number
  empty: number
  failed: number
  byReason: Record<string, number>
  stillFailing: string[]
}

export function buildReport(rounds: Record<number, CampaignRow[]>): CollectionReport
export function buildPassList(rounds: Record<number, CampaignRow[]>): string[]
export function renderMarkdown(collection: string, r: CollectionReport): string
