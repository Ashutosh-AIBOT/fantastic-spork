import { viewSandbox } from '../chromium-switches'
import { BrowserWindow, session } from 'electron'
import { CHROME_USER_AGENT } from '../profiles/session-partition'
import { log } from '../logging'
import { partitionForTab } from './browser-http'

/**
 * Developer diagnostic: with COSMIC_PROBE_URL set, opens that page once in a tab's signed-in session (COSMIC_PROBE_TAB, default naukri) and logs the buttons,
 * inputs and visible text it finds. Read-only: it never clicks, types or submits.
 */
export async function probePageFromEnv(userData: string): Promise<void> {
  const url = process.env.COSMIC_PROBE_URL
  if (!url) return
  const tab = process.env.COSMIC_PROBE_TAB ?? 'naukri'
  const win = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { session: session.fromPartition(await partitionForTab(userData, tab, `persist:scraper-${tab}`)), sandbox: viewSandbox() } })
  try {
    win.webContents.setUserAgent(CHROME_USER_AGENT)
    await win.loadURL(url)
    await new Promise((r) => setTimeout(r, 8000))
    const report = await win.webContents.executeJavaScript(`JSON.stringify({
      url: location.href, title: document.title,
      buttons: [...document.querySelectorAll('button, a[role=button], a.apply, [class*=apply]')].map(e => ({ tag: e.tagName, id: e.id, cls: String(e.className).slice(0, 60), text: (e.textContent || '').trim().slice(0, 50) })).filter(b => b.text).slice(0, 25),
      inputs: [...document.querySelectorAll('input, select, textarea')].map(e => ({ type: e.type, name: e.name, ph: e.placeholder })).slice(0, 15),
      chatbot: !!document.querySelector('[class*=chatbot], [id*=chatbot]'),
      signedIn: /logout|my naukri/i.test(document.body.innerText),
      text: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 700)
    })`) as string
    log.info('page-probe', { report: JSON.parse(report) })
  } catch (err) { log.warn('page-probe failed', { error: String(err) }) } finally { if (!win.isDestroyed()) win.destroy() }
}
