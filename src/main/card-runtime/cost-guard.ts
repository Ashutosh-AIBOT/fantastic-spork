export interface CostQuotaEntry {
  cardId: string
  provider: string
  unit: 'chars' | 'tokens' | 'api_units' | 'usd_cents'
  used: number
  cap: number
  period: 'daily' | 'monthly'
  periodKey: string
}

export interface CostCheckResult {
  allowed: boolean
  tier: 'tier0_free' | 'tier1_quota' | 'blocked_cap'
  warn80: boolean
  remaining: number
  reason?: string
}

/** Per-card free-first CostGuard: defaults to $0 spend, warns at 80%, and degrades to Tier 0 at 100%. */
export class CostGuard {
  private readonly ledgers = new Map<string, CostQuotaEntry>()
  private readonly monthlyCapsUsd = new Map<string, number>()

  setCardMonthlyCapUsd(cardId: string, usd: number): void {
    this.monthlyCapsUsd.set(cardId, Math.max(0, usd))
  }

  getCardMonthlyCapUsd(cardId: string): number {
    return this.monthlyCapsUsd.get(cardId) ?? 0
  }

  configureQuota(cardId: string, provider: string, unit: CostQuotaEntry['unit'], cap: number, period: 'daily' | 'monthly', now = Date.now()): void {
    const key = `${cardId}:${provider}:${period}`
    const periodKey = this.periodKeyOf(period, now)
    const cur = this.ledgers.get(key)
    if (cur && cur.periodKey === periodKey) {
      cur.cap = Math.max(0, cap)
      return
    }
    this.ledgers.set(key, { cardId, provider, unit, used: 0, cap: Math.max(0, cap), period, periodKey })
  }

  checkBeforeSpend(cardId: string, provider: string, estimate: number, period: 'daily' | 'monthly' = 'daily', now = Date.now()): CostCheckResult {
    const key = `${cardId}:${provider}:${period}`
    const cur = this.ledgers.get(key)
    if (!cur) return { allowed: true, tier: 'tier0_free', warn80: false, remaining: Number.POSITIVE_INFINITY }
    this.resetIfNeeded(cur, now)
    const next = cur.used + Math.max(0, estimate)
    if (next > cur.cap) {
      return {
        allowed: false,
        tier: 'blocked_cap',
        warn80: true,
        remaining: Math.max(0, cur.cap - cur.used),
        reason: `${provider} ${period} quota reached (${cur.used}/${cur.cap} ${cur.unit}); degrading to Tier 0 free local mode.`
      }
    }
    const warn80 = cur.cap > 0 && next / cur.cap >= 0.8
    return { allowed: true, tier: 'tier1_quota', warn80, remaining: Math.max(0, cur.cap - next) }
  }

  recordUsage(cardId: string, provider: string, amount: number, period: 'daily' | 'monthly' = 'daily', now = Date.now()): CostQuotaEntry | null {
    const cur = this.ledgers.get(`${cardId}:${provider}:${period}`)
    if (!cur) return null
    this.resetIfNeeded(cur, now)
    cur.used += Math.max(0, amount)
    return { ...cur }
  }

  listForCard(cardId: string): CostQuotaEntry[] {
    return [...this.ledgers.values()].filter((e) => e.cardId === cardId).map((e) => ({ ...e }))
  }

  /** Idempotent period reset: safe to call repeatedly in the same day/month. */
  private resetIfNeeded(entry: CostQuotaEntry, now: number): void {
    const k = this.periodKeyOf(entry.period, now)
    if (entry.periodKey !== k) {
      entry.used = 0
      entry.periodKey = k
    }
  }

  private periodKeyOf(period: 'daily' | 'monthly', now: number): string {
    const iso = new Date(now).toISOString()
    return period === 'daily' ? iso.slice(0, 10) : iso.slice(0, 7)
  }
}
