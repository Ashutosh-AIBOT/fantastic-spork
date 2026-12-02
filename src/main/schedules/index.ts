import { join } from 'node:path'
import { IpcChannels } from '../../shared/ipc-contract'
import type { Cadence, UserSchedule } from '../../shared/schedules'
import { cadenceText } from '../../shared/schedules'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { activityJobsState, cardActivity } from '../card-activity'
import { getLatestMorningReport, readLastFullScanAt } from '../laptop'
import { intelAgeDays } from '../../../security-scanner/intel/refresh'
import { listSystemJobs, realJobSources } from './system-jobs'
import { UserScheduleStore } from './user-store'

export { listSystemJobs } from './system-jobs'
export { UserScheduleStore } from './user-store'

let timer: ReturnType<typeof setInterval> | null = null
let appStore: UserScheduleStore | null = null
let appSources: ReturnType<typeof realJobSources> | null = null

/** The app's schedule store and system jobs, for agent tools (null before registerSchedules ran). */
export const appSchedules = (): UserScheduleStore | null => appStore
export const appSystemJobs = (): ReturnType<typeof listSystemJobs> => (appSources ? listSystemJobs(appSources) : [])

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** Fires due schedules: a desktop notification and an event in that card's own log. */
export function fireDue(store: UserScheduleStore, notify: (title: string, body: string) => void): UserSchedule[] {
  const due = store.takeDue()
  for (const s of due) {
    notify(`⏰ ${s.title}`, s.note ?? cadenceText(s.cadence))
    try {
      const level = s.cardPath?.at(-1)?.level ?? 'app'
      cardActivity()?.append([{ t: Date.now(), cardId: s.cardId, level, kind: 'log', path: s.cardPath, source: { layer: 'main', method: 'schedule fire' }, outcome: 'ok', detail: `schedule "${s.title}" (${cadenceText(s.cadence)})` }])
    } catch { /* the notification already went out */ }
  }
  return due
}

/** "Schedules & checks" on every card: the system jobs (read-only) and the person's own schedules per card. */
export function registerSchedules(userData: string): UserScheduleStore {
  const store = new UserScheduleStore(join(userData, 'card-schedules.json'))
  appStore = store
  const sources = realJobSources({ morningReport: () => getLatestMorningReport(), lastFullAt: () => readLastFullScanAt(), intelAgeDays: () => intelAgeDays(), activity: activityJobsState })
  appSources = sources
  handleInvoke(IpcChannels.SchedulesSystem, async () => { try { return { ok: true as const, value: listSystemJobs(sources) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.SchedulesList, async (q: { cardId: string; path?: UserSchedule['cardPath']; includeChildren?: boolean }) => { try { return { ok: true as const, value: store.list({ cardId: String(q?.cardId ?? ''), path: Array.isArray(q?.path) ? q.path : undefined, includeChildren: q?.includeChildren === true }) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.SchedulesAdd, async (q: { cardId: string; cardPath?: UserSchedule['cardPath']; title: string; note?: string; cadence: Cadence }) => { try { return { ok: true as const, value: store.add({ cardId: String(q?.cardId ?? ''), cardPath: Array.isArray(q?.cardPath) ? q.cardPath : undefined, title: String(q?.title ?? ''), note: q?.note, cadence: q?.cadence }) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.SchedulesSetEnabled, async (q: { cardId: string; id: string; enabled: boolean }) => { try { return { ok: true as const, value: store.setEnabled(String(q?.cardId), String(q?.id), q?.enabled === true) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.SchedulesRemove, async (q: { cardId: string; id: string }) => { try { return { ok: true as const, value: store.remove(String(q?.cardId), String(q?.id)) } } catch (e) { return fail(e) } })
  const notify = (title: string, body: string): void => {
    void import('electron').then(({ Notification }) => { if (Notification.isSupported()) new Notification({ title, body }).show() }).catch(() => undefined)
  }
  if (!timer) {
    const startup = setTimeout(() => { try { fireDue(store, notify) } catch (e) { log.warn('schedule startup check failed', { error: String(e) }) } }, 10_000)
    startup.unref?.()
    timer = setInterval(() => { try { fireDue(store, notify) } catch (e) { log.warn('schedule runner failed', { error: String(e) }) } }, 60_000)
    timer.unref?.()
    void import('electron').then(({ app }) => app?.once?.('before-quit', stopSchedules)).catch(() => undefined)
  }
  return store
}

export function stopSchedules(): void { if (timer) { clearInterval(timer); timer = null } }
