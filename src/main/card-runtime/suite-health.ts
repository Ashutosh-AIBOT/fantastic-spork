export interface SuiteHealthRecord {
  suiteId: string
  capabilities: readonly ('read' | 'write' | 'scrape')[]
  rateLimitPerMin: number
  authState: 'connected' | 'needs_login' | 'unknown'
  consecutiveErrors: number
  disabled: boolean
  lastError?: string
  updatedAt: string
}

/** Tracks live suite health and auto-disables repeatedly failing suites until re-authenticated. */
export class SuiteHealthTracker {
  private readonly records = new Map<string, SuiteHealthRecord>()

  constructor(private readonly disableThreshold = 3) {}

  register(suiteId: string, capabilities: readonly ('read' | 'write' | 'scrape')[], rateLimitPerMin = 30): void {
    if (this.records.has(suiteId)) return
    this.records.set(suiteId, {
      suiteId,
      capabilities,
      rateLimitPerMin,
      authState: 'unknown',
      consecutiveErrors: 0,
      disabled: false,
      updatedAt: new Date().toISOString()
    })
  }

  recordSuccess(suiteId: string): void {
    const cur = this.records.get(suiteId)
    if (!cur) return
    cur.authState = 'connected'
    cur.consecutiveErrors = 0
    cur.disabled = false
    cur.lastError = undefined
    cur.updatedAt = new Date().toISOString()
  }

  recordFailure(suiteId: string, error: string, needsLogin = false): SuiteHealthRecord | null {
    const cur = this.records.get(suiteId)
    if (!cur) return null
    cur.consecutiveErrors += 1
    cur.lastError = error.slice(0, 200)
    if (needsLogin) cur.authState = 'needs_login'
    if (cur.consecutiveErrors >= this.disableThreshold) cur.disabled = true
    cur.updatedAt = new Date().toISOString()
    return { ...cur }
  }

  list(): SuiteHealthRecord[] {
    return [...this.records.values()].map((r) => ({ ...r }))
  }
}
