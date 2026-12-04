import { join } from 'node:path'
import { homedir } from 'node:os'
import { BrowserWindow } from 'electron'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import { cardActivity } from '../card-activity'
import { OWNER_ID, personOfCardId } from '../../shared/scraper-control'
import type { ImproveStatus } from '../../shared/mirror'
import { MirrorService, type MirrorDeps } from './service'

export { MirrorService, parseAgentReply } from './service'
export { CardEveningResearch, formatSlotTime, randomEveningSlot, type CardEveningDeps, type CardEveningResult, type EveningCardTarget } from './card-evening-research'
let svc: MirrorService | null = null
export const mirror = (): MirrorService | null => svc
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** Every event of the person's cards on a local day, from the activity store (the owner also owns the app-level events). */
export function eventsOf(personId: string, day: string): ReturnType<NonNullable<ReturnType<typeof cardActivity>>['read']> {
  const store = cardActivity(); if (!store) return []
  const out: ReturnType<typeof store.read> = []
  for (const c of store.cards()) if (personOfCardId(c.cardId) === personId || (c.cardId === 'app' && personId === OWNER_ID)) out.push(...store.read({ cardId: c.cardId, day, limit: 20_000 }))
  return out
}

/** The window's own changes (minimise, maximise, restore, full screen) go to the activity log with their real time, so the analysis can see what happened to the window and when. */
export function watchWindowEvents(win: Pick<BrowserWindow, 'on'>): void {
  const log = (detail: string): void => { try { cardActivity()?.append([{ t: Date.now(), kind: 'log', cardId: 'app', level: 'app', detail, source: { layer: 'main', method: 'window' } }]) } catch { /* only a log line */ } }
  for (const [ev, text] of [['minimize', 'window: minimized'], ['maximize', 'window: maximized'], ['unmaximize', 'window: restored'], ['restore', 'window: restored'], ['enter-full-screen', 'window: entered full screen'], ['leave-full-screen', 'window: left full screen']] as const) win.on(ev as never, () => log(text))
}

export function registerMirror(w: Pick<MirrorDeps, 'work' | 'ask' | 'guard' | 'record'> & { people?: () => string[] }, dir = join(homedir(), '.cosmic', 'mirror')): MirrorService {
  svc = new MirrorService({ dir, events: eventsOf, work: w.work, ask: w.ask, guard: w.guard, record: w.record, people: w.people ?? (() => [OWNER_ID]) })
  const s = svc
  handleInvoke(IpcChannels.MirrorState, async (q: { personId: string; day?: string }) => { try { const days = s.days(q.personId); const day = q.day && days.includes(q.day) ? q.day : days[0] ?? null; return { ok: true as const, value: { day, days, analysis: day ? s.analysis(q.personId, day) : null, improvements: s.improvements(q.personId), settings: s.settings() } } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.MirrorRun, async (q: { personId: string; day?: string; agent?: boolean }) => { try { return { ok: true as const, value: await s.run(q.personId, q.day ?? new Date().toLocaleDateString('en-CA'), { agent: q.agent }) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.MirrorMark, async (q: { personId: string; id: string; status: ImproveStatus; note?: string }) => { try { return { ok: true as const, value: s.mark(q.personId, q.id, q.status, q.note, 'owner') } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.MirrorSettings, async (p: Record<string, unknown>) => { try { return { ok: true as const, value: s.setSettings(p) } } catch (e) { return fail(e) } })
  const first = setTimeout(() => void s.tick().catch(() => undefined), 90_000); first.unref()
  const every = setInterval(() => void s.tick().catch(() => undefined), 10 * 60_000); every.unref()
  return s
}
