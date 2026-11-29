import { join } from 'node:path'
import { homedir } from 'node:os'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import { WorkJournal } from './journal'
import { rollupDay, isDay, localDay } from '../../shared/report-centre'

export { WorkJournal } from './journal'
let journal: WorkJournal | null = null
/** The app's work journal (created on first use; `~/.cosmic/report/work`). */
export const workJournal = (dir = join(homedir(), '.cosmic', 'report', 'work')): WorkJournal => (journal ??= new WorkJournal(dir))

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** Report Centre channels: one day of Xomni work, the list of days, and a note the owner writes by hand. */
export function registerReportCentre(j: WorkJournal = workJournal()): void {
  j.prune()
  handleInvoke(IpcChannels.ReportWorkDay, async (day?: string) => { try { const d = isDay(day) ? day : localDay(Date.now()); return { ok: true as const, value: rollupDay(d, j.readDay(d)) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ReportWorkDays, async () => { try { return { ok: true as const, value: j.listDays() } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ReportWorkRecent, async (days?: number) => { try { return { ok: true as const, value: j.recent(Math.min(Math.max(Number(days) || 14, 1), 90)) } } catch (e) { return fail(e) } })
}
