import type { MorningRoutineReport } from '../../shared/laptop-routine'

export interface Line { kind: 'cleanup' | 'scrape' | 'research'; title: string; detail?: string; status: 'info' | 'done' | 'missed' }
const gb = (b: number): string => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.round(b / 1e6)} MB`)

/** What the morning routine did, as journal lines for Xomni Work (clean-up, sync, scan, backup). */
export function morningLines(r: MorningRoutineReport): Line[] {
  const out: Line[] = [{ kind: 'cleanup', status: 'done', title: `Morning routine: synced ${r.syncSummary.syncedCount} of ${r.syncSummary.totalRepos} repos`, detail: r.syncSummary.conflictCount + r.syncSummary.errorCount ? `${r.syncSummary.conflictCount} conflicts, ${r.syncSummary.errorCount} errors` : undefined }]
  out.push({ kind: 'cleanup', status: r.miniScan.counts.critical + r.miniScan.counts.high ? 'missed' : 'done', title: `Mini scan: ${r.miniScan.counts.critical} critical, ${r.miniScan.counts.high} high findings` })
  if (r.cleanupProposal.reclaimableCount || r.cleanupProposal.safeReposCount) out.push({ kind: 'cleanup', status: 'info', title: `Clean-up plan ready: ${r.cleanupProposal.reclaimableCount} items (${gb(r.cleanupProposal.totalReclaimableBytes)}) to reclaim`, detail: 'Waits for your OK; nothing was deleted.' })
  if (r.trashPurged) out.push({ kind: 'cleanup', status: 'done', title: `Emptied ${r.trashPurged} item${r.trashPurged === 1 ? '' : 's'} from the Cosmic trash (older than 7 days)` })
  if (r.vaultBackup?.ran) out.push({ kind: 'cleanup', status: r.vaultBackup.ok ? 'done' : 'missed', title: r.vaultBackup.ok ? 'Encrypted backup finished' : 'Encrypted backup failed', detail: r.vaultBackup.note })
  return out
}

/** A finished research job as one line: what was asked and how it ended. */
export function researchLine(job: { question: string; state: string; partialReason?: string } | null): Line | null {
  if (!job || !['done', 'partial', 'failed'].includes(job.state)) return null
  const q = job.question.replace(/\s+/g, ' ').slice(0, 110)
  return { kind: 'research', status: job.state === 'failed' ? 'missed' : 'done', title: `Research ${job.state === 'done' ? 'finished' : job.state}: ${q}`, detail: job.partialReason }
}

/** Scraper runs are thousands a day, so they are counted and written as one line every 30 minutes. */
export class ScrapeTally {
  private sites = 0; private items = 0; private fresh = 0; private failed = 0; private since = 0
  constructor(private readonly every = 30 * 60_000) {}
  add(run: { items: number; newItems: number; outcome: string }, now: number): Line | null {
    if (!this.since) this.since = now
    this.sites++; this.items += run.items; this.fresh += run.newItems; if (!/^(ok|done|success)/i.test(run.outcome) && run.items === 0) this.failed++
    if (now - this.since < this.every) return null
    const line: Line = { kind: 'scrape', status: 'done', title: `Scrapers read ${this.sites} sites: ${this.fresh} new items (${this.items} seen)`, detail: this.failed ? `${this.failed} read nothing` : undefined }
    this.sites = this.items = this.fresh = this.failed = 0; this.since = now
    return line
  }
}
