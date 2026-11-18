import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { BrowserWindow, session } from 'electron'
import { detectChallenge } from '../../suites-collection/jobportals-scrapper/shared-jobportal'
import type { PoliteHttp } from '../../suites-collection/website-scrapers/shared-website-scraper'
import { CHROME_USER_AGENT } from '../profiles/session-partition'

const SETTLE_MS = 6000
const GAP_MS = 4000

/** The person's own signed-in session for a website tab (`persist:profile-<id>-link-<tab>`), when one exists; otherwise a plain anonymous session. */
export async function partitionForTab(userData: string, tab: string, fallback: string): Promise<string> {
  try {
    const names = await readdir(join(userData, 'Partitions'))
    const hit = names.find((n) => n.startsWith('profile-') && n.endsWith(`-link-${tab}`))
    return hit ? `persist:${hit}` : fallback
  } catch { return fallback }
}

/**
 * A fetcher that renders the page in the app's own browser (a hidden window) and returns the finished page. For websites that build their pages with script.
 * One page at a time, with a pause between pages. A bot check, captcha or block is reported as HTTP 403 and never worked around.
 */
export function createBrowserHttp(partition: () => Promise<string>): PoliteHttp {
  let last = 0
  let chain: Promise<unknown> = Promise.resolve()
  const load = async (url: string): Promise<{ status: number; body: string; finalUrl: string; contentType: string }> => {
    const wait = last + GAP_MS - Date.now()
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    const win = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { session: session.fromPartition(await partition()), sandbox: true } })
    try {
      win.webContents.setUserAgent(CHROME_USER_AGENT)
      await win.loadURL(url)
      await new Promise((r) => setTimeout(r, SETTLE_MS))
      const body = await win.webContents.executeJavaScript('document.documentElement.outerHTML') as string
      const text = await win.webContents.executeJavaScript('document.body.innerText.slice(0, 4000)') as string
      const finalUrl = win.webContents.getURL()
      return { status: detectChallenge({ url: finalUrl, title: win.webContents.getTitle(), text }) ? 403 : 200, body, finalUrl, contentType: 'text/html' }
    } finally { last = Date.now(); if (!win.isDestroyed()) win.destroy() }
  }
  return { get: (url) => { const run = chain.then(() => load(url)); chain = run.catch(() => undefined); return run } }
}

/** Sends pages of the listed hosts to the browser fetcher and everything else to the polite fetcher. */
export function routeHttp(plain: PoliteHttp, browser: PoliteHttp, browserHosts: readonly string[]): PoliteHttp {
  return { get: (url, opts) => (browserHosts.some((h) => new URL(url).hostname.endsWith(h)) ? browser.get(url, opts) : plain.get(url, opts)) }
}
