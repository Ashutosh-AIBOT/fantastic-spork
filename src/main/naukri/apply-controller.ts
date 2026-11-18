import { BrowserWindow, session } from 'electron'
import { SNAPSHOT_SCRIPT, canApply, classifyAfterClick, classifyJobPage, type JobPageReport, type NaukriService, type PageSnapshot } from '../../suites-collection/jobportals-scrapper/naukri'
import type { NaukriApplyOpened, NaukriApplyPressed } from '../../shared/ipc-contract'
import { CHROME_USER_AGENT } from '../profiles/session-partition'
import { log } from '../logging'
import { partitionForTab } from '../website-scrapers'

interface Io { write: (key: string, text: string) => Promise<void> }
interface Open { key: string; win: BrowserWindow; title: string; company: string; left: string | null; report: JobPageReport }
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const onNaukri = (url: string): boolean => { try { return new URL(url).hostname.endsWith('naukri.com') } catch { return false } }

/**
 * The supervised apply window: a visible window in the person's signed-in Naukri session. It opens one saved job and reads what Naukri offers; it presses
 * Apply only when asked after the person confirmed, and only if every limit allows it. A page it does not know is saved to a file so the reader can learn it.
 * It never works around a check; the person can use the window themselves at any time.
 */
export function createApplyController(userData: string, service: NaukriService, io: Io) {
  let open: Open | null = null
  const snapshot = async (w: BrowserWindow): Promise<PageSnapshot> => (await w.webContents.executeJavaScript(SNAPSHOT_SCRIPT)) as PageSnapshot
  const signedIn = async (w: BrowserWindow): Promise<boolean> => (await w.webContents.session.cookies.get({ url: 'https://www.naukri.com', name: 'nauk_at' })).length > 0
  const close = (): void => { if (open && !open.win.isDestroyed()) open.win.destroy(); open = null }

  return {
    close,
    async open(key: string): Promise<NaukriApplyOpened> {
      const job = await service.job(key)
      if (!job) throw new Error('That job is not saved any more.')
      close()
      const win = new BrowserWindow({ width: 1100, height: 820, title: `Naukri — ${job.title}`, webPreferences: { session: session.fromPartition(await partitionForTab(userData, 'naukri', 'persist:scraper-naukri')), sandbox: true } })
      win.webContents.setUserAgent(CHROME_USER_AGENT)
      const o: Open = { key, win, title: job.title, company: job.company, left: null, report: { state: 'unknown', detail: '' } }
      const left = (url: string): void => { if (!onNaukri(url)) o.left = url }
      win.webContents.setWindowOpenHandler(({ url }) => { if (onNaukri(url)) void win.loadURL(url); else left(url); return { action: 'deny' } })
      win.webContents.on('will-navigate', (e, url) => { if (!onNaukri(url)) { e.preventDefault(); left(url) } })
      await win.loadURL(job.url); await wait(6000)
      o.report = classifyJobPage(await snapshot(win), await signedIn(win)); open = o
      return { title: job.title, company: job.company, state: o.report.state, detail: o.report.detail }
    },
    async press(key: string): Promise<NaukriApplyPressed> {
      const o = open
      if (!o || o.key !== key || o.win.isDestroyed()) return { ok: false, reason: 'Open the job first.' }
      const room = await service.applyRoom(key)
      const fresh = classifyJobPage(await snapshot(o.win), await signedIn(o.win))
      const verdict = canApply({ settings: room.settings, today: room.today, lastHour: room.lastHour, alreadyApplied: room.alreadyApplied, page: fresh })
      if (!verdict.ok) return { ok: false, reason: verdict.reason }
      await o.win.webContents.executeJavaScript("document.getElementById('apply-button')?.click()")
      await wait(7000)
      const after = await snapshot(o.win); const result = classifyAfterClick(after, o.left)
      await service.recordApply({ key, title: o.title, company: o.company, state: result.state, detail: result.detail })
      if (result.state === 'questions' || result.state === 'unknown') await io.write(`naukri/apply-snapshots/${Date.now()}.json`, JSON.stringify({ job: o.title, result, after }))
      log.info('naukri apply pressed', { state: result.state })
      return { ok: true, state: result.state, detail: result.detail, questions: result.questions }
    }
  }
}
