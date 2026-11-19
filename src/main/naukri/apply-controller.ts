import { BrowserWindow, session } from 'electron'
import { SNAPSHOT_SCRIPT, SUBMIT_SCRIPT, canApply, classifyAfterClick, classifyJobPage, draftAnswers, fillScript, type Draft, type JobPageReport, type NaukriService, type PageSnapshot, type Question } from '../../All-Scrapping/suites-collection/jobportals-scrapper/naukri'
import type { NaukriApplyOpened, NaukriApplyPressed, NaukriPerson } from '../../shared/ipc-contract'
import { CHROME_USER_AGENT } from '../profiles/session-partition'
import { log } from '../logging'
import { partitionForTab } from '../website-scrapers'

interface Deps { userData: string; service: NaukriService; io: { write: (key: string, text: string) => Promise<void> }; person: () => Promise<NaukriPerson>; askAnswer?: (label: string, options: string[]) => Promise<string | null> }
interface Open { key: string; win: BrowserWindow; title: string; company: string; left: string | null; report: JobPageReport; questions: Question[] }
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const onNaukri = (url: string): boolean => { try { return new URL(url).hostname.endsWith('naukri.com') } catch { return false } }

/**
 * The apply window: a window in the person's signed-in Naukri session. Supervised use (`open`, `press`, `draft`, `fill`): the window is visible, nothing is pressed
 * until the person confirmed, and the person submits questions themselves. Auto use (`applyOne`): the same steps in a hidden window, only with answers that are known.
 * Every limit is checked before Apply; a check or captcha is never worked around; pages it does not know are saved to a file so the reader can learn them.
 */
export function createApplyController(d: Deps) {
  let open: Open | null = null
  const snapshot = async (w: BrowserWindow): Promise<PageSnapshot> => (await w.webContents.executeJavaScript(SNAPSHOT_SCRIPT)) as PageSnapshot
  const signedIn = async (w: BrowserWindow): Promise<boolean> => (await w.webContents.session.cookies.get({ url: 'https://www.naukri.com', name: 'nauk_at' })).length > 0
  const close = (): void => { if (open && !open.win.isDestroyed()) open.win.destroy(); open = null }

  async function openJob(key: string, show: boolean): Promise<NaukriApplyOpened> {
    const job = await d.service.job(key)
    if (!job) throw new Error('That job is not saved any more.')
    close()
    const win = new BrowserWindow({ show, width: 1100, height: 820, title: `Naukri — ${job.title}`, webPreferences: { session: session.fromPartition(await partitionForTab(d.userData, 'naukri', 'persist:scraper-naukri')), sandbox: true } })
    win.webContents.setUserAgent(CHROME_USER_AGENT)
    const o: Open = { key, win, title: job.title, company: job.company, left: null, report: { state: 'unknown', detail: '' }, questions: [] }
    const left = (url: string): void => { if (!onNaukri(url)) o.left = url }
    win.webContents.setWindowOpenHandler(({ url }) => { if (onNaukri(url)) void win.loadURL(url); else left(url); return { action: 'deny' } })
    win.webContents.on('will-navigate', (e, url) => { if (!onNaukri(url)) { e.preventDefault(); left(url) } })
    await win.loadURL(job.url); await wait(6000)
    o.report = classifyJobPage(await snapshot(win), await signedIn(win)); open = o
    return { title: job.title, company: job.company, state: o.report.state, detail: o.report.detail }
  }

  async function press(key: string): Promise<NaukriApplyPressed> {
    const o = open
    if (!o || o.key !== key || o.win.isDestroyed()) return { ok: false, reason: 'Open the job first.' }
    const room = await d.service.applyRoom(key)
    const verdict = canApply({ settings: room.settings, today: room.today, lastHour: room.lastHour, alreadyApplied: room.alreadyApplied, page: classifyJobPage(await snapshot(o.win), await signedIn(o.win)) })
    if (!verdict.ok) return { ok: false, reason: verdict.reason }
    await o.win.webContents.executeJavaScript("document.getElementById('apply-button')?.click()")
    await wait(7000)
    const after = await snapshot(o.win); const result = classifyAfterClick(after, o.left); o.questions = result.questions
    if (result.state !== 'questions') await d.service.recordApply({ key, title: o.title, company: o.company, state: result.state, detail: result.detail })
    if (result.state === 'questions' || result.state === 'unknown') await d.io.write(`naukri/apply-snapshots/${Date.now()}.json`, JSON.stringify({ job: o.title, result, after }))
    log.info('naukri apply pressed', { state: result.state })
    return { ok: true, state: result.state, detail: result.detail, questions: result.questions }
  }

  const draft = async (allowAi: boolean): Promise<Draft[]> => draftAnswers(open?.questions ?? [], await d.person(), allowAi ? d.askAnswer : undefined)

  /** Auto: the whole apply in a hidden window. Applies only when every question has a known answer; otherwise the job is skipped and logged. */
  async function applyOne(key: string): Promise<{ state: string; detail: string }> {
    const job = await d.service.job(key); const base = { key, title: job?.title ?? '', company: job?.company ?? '' }
    const skip = async (state: string, detail: string): Promise<{ state: string; detail: string }> => { await d.service.recordApply({ ...base, state, detail }); return { state, detail } }
    try {
      const page = await openJob(key, false)
      if (page.state !== 'ready') return await skip(`skipped-${page.state}`, page.detail)
      const r = await press(key)
      if (!r.ok) return { state: 'refused', detail: r.reason }
      if (r.state !== 'questions') return { state: r.state, detail: r.detail }
      const drafts = await draft((await d.service.applyRoom(key)).settings.aiAnswers)
      const gaps = drafts.filter((x) => x.value === null)
      if (gaps.length) return await skip('skipped-questions', `Naukri asked: ${gaps.map((g) => g.label).join('; ')}. I have no answer, so I did not apply.`)
      await open!.win.webContents.executeJavaScript(fillScript(drafts))
      await open!.win.webContents.executeJavaScript(SUBMIT_SCRIPT); await wait(6000)
      const result = classifyAfterClick(await snapshot(open!.win), open!.left)
      return await skip(result.state, result.state === 'applied' ? `Answered ${drafts.length} question(s) (${[...new Set(drafts.map((x) => x.source))].join(', ')}).` : result.detail)
    } catch (err) { return await skip('error', String(err).slice(0, 160)) } finally { close() }
  }

  return {
    close, press, applyOne,
    open: (key: string): Promise<NaukriApplyOpened> => openJob(key, true),
    draft: (): Promise<Draft[]> => draft(true),
    async fill(drafts: Draft[]): Promise<number> { return open && !open.win.isDestroyed() ? ((await open.win.webContents.executeJavaScript(fillScript(drafts))) as number) : 0 }
  }
}
