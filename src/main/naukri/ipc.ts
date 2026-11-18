import { mkdir, readFile } from 'node:fs/promises'
import { BrowserWindow } from 'electron'
import { dirname, join } from 'node:path'
import { IpcChannels, type NaukriResult } from '../../shared/ipc-contract'
import { parseSearch } from '../../suites-collection/jobportals-scrapper/job-engine'
import { atomicWriteFile } from '../storage/atomic-write'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { createBrowserHttp, partitionForTab } from '../website-scrapers'
import { createNaukriService, type NaukriService } from './service'

const reply = async <T>(fn: () => Promise<T>): Promise<NaukriResult<T>> => {
  try { return { ok: true, value: await fn() } } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) } }
}

/** Naukri suite channels: state, run now, save settings; plus the scheduler. Reads pages in the person's own signed-in Naukri tab session when there is one. */
export function registerNaukriIpc(userData: string): () => void {
  const file = (k: string): string => join(userData, k)
  const io = {
    read: async (k: string): Promise<string | null> => { try { return await readFile(file(k), 'utf8') } catch { return null } },
    write: async (k: string, t: string): Promise<void> => { await mkdir(dirname(file(k)), { recursive: true }); await atomicWriteFile(file(k), t) }
  }
  const http = createBrowserHttp(() => partitionForTab(userData, 'naukri', 'persist:scraper-naukri'))
  const service: NaukriService = createNaukriService({ http, io, parse: parseSearch, log: (m, meta) => log.info(m, meta), onChange: () => BrowserWindow.getAllWindows().forEach((w) => { if (!w.isDestroyed()) w.webContents.send(IpcChannels.NaukriChanged) }) })
  const timer = setInterval(() => { void service.tick().catch((e) => log.warn('naukri tick failed', { error: String(e) })) }, 60_000)
  handleInvoke(IpcChannels.NaukriState, () => reply(() => service.state()))
  handleInvoke(IpcChannels.NaukriRun, () => reply(() => service.run('manual')))
  handleInvoke(IpcChannels.NaukriSaveSettings, (patch: Record<string, unknown>) => reply(() => service.saveSettings(patch ?? {})))
  if (process.env.COSMIC_JOB_RUN === 'naukri') void service.run('manual').catch((e) => log.warn('naukri run failed', { error: String(e) }))
  return () => clearInterval(timer)
}
