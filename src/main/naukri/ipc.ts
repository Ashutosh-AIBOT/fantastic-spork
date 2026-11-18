import { mkdir, readFile } from 'node:fs/promises'
import { BrowserWindow } from 'electron'
import { dirname, join } from 'node:path'
import { IpcChannels, type NaukriResult } from '../../shared/ipc-contract'
import { parseSearch } from '../../suites-collection/jobportals-scrapper/job-engine'
import { atomicWriteFile } from '../storage/atomic-write'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { createApplyController } from './apply-controller'
import { readResumes } from './resume-files'
import { createBrowserHttp, partitionForTab } from '../website-scrapers'
import { createNaukriAgent, createNaukriService, createPersonStore, type ChatMessage, type NaukriService } from '../../suites-collection/jobportals-scrapper/naukri'

const reply = async <T>(fn: () => Promise<T>): Promise<NaukriResult<T>> => {
  try { return { ok: true, value: await fn() } } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) } }
}

/** Naukri suite channels: state, run now, save settings; plus the scheduler. Reads pages in the person's own signed-in Naukri tab session when there is one. */
export function registerNaukriIpc(userData: string, ai?: { chat: (messages: ChatMessage[]) => Promise<string | null> }): () => void {
  const file = (k: string): string => join(userData, k)
  const io = {
    read: async (k: string): Promise<string | null> => { try { return await readFile(file(k), 'utf8') } catch { return null } },
    write: async (k: string, t: string): Promise<void> => { await mkdir(dirname(file(k)), { recursive: true }); await atomicWriteFile(file(k), t) }
  }
  const http = createBrowserHttp(() => partitionForTab(userData, 'naukri', 'persist:scraper-naukri'))
  const service: NaukriService = createNaukriService({ http, io, parse: parseSearch, log: (m, meta) => log.info(m, meta), onChange: () => BrowserWindow.getAllWindows().forEach((w) => { if (!w.isDestroyed()) w.webContents.send(IpcChannels.NaukriChanged) }) })
  const years = async (): Promise<number> => { try { return Number((JSON.parse((await io.read('job-profile.json')) ?? '') as { match?: { experienceYears?: number } }).match?.experienceYears ?? 0) } catch { return 0 } }
  const person = createPersonStore({ io, resumes: () => readResumes(userData), years })
  const resumeText = async (): Promise<string> => (await readResumes(userData))[0]?.text ?? ''
  const agent = createNaukriAgent({ state: () => service.state(), run: () => service.run('manual'), saveSettings: (p) => service.saveSettings(p), ask: ai?.chat, years, person: () => person.get(), setAnswer: (k, v) => person.setAnswer(k, v), resumeText })
  const apply = createApplyController(userData, service, io)
  const timer = setInterval(() => { void service.tick().catch((e) => log.warn('naukri tick failed', { error: String(e) })) }, 60_000)
  handleInvoke(IpcChannels.NaukriState, () => reply(() => service.state()))
  handleInvoke(IpcChannels.NaukriRun, () => reply(() => service.run('manual')))
  handleInvoke(IpcChannels.NaukriMarkApplied, (p: { key?: string; applied?: boolean }) => reply(async () => { await service.markApplied(String(p?.key ?? ''), p?.applied !== false); return null }))
  handleInvoke(IpcChannels.NaukriAgent, (p: { message?: string; history?: Array<{ role: 'user' | 'agent'; text: string }> }) => reply(() => agent(String(p?.message ?? ''), Array.isArray(p?.history) ? p.history : [])))
  handleInvoke(IpcChannels.NaukriApplyOpen, (key: string) => reply(() => apply.open(String(key))))
  handleInvoke(IpcChannels.NaukriApplyPress, (key: string) => reply(() => apply.press(String(key))))
  handleInvoke(IpcChannels.NaukriApplyClose, () => reply(async () => { apply.close(); return null }))
  handleInvoke(IpcChannels.NaukriPerson, () => reply(() => person.get()))
  handleInvoke(IpcChannels.NaukriRefreshPerson, () => reply(() => person.refresh()))
  handleInvoke(IpcChannels.NaukriSetAnswer, (p: { label?: string; value?: string | null }) => reply(() => person.setAnswer(String(p?.label ?? ''), p?.value ?? null)))
  handleInvoke(IpcChannels.NaukriSaveSettings, (patch: Record<string, unknown>) => reply(() => service.saveSettings(patch ?? {})))
  if (process.env.COSMIC_JOB_RUN === 'naukri') void service.run('manual').catch((e) => log.warn('naukri run failed', { error: String(e) }))
  return () => clearInterval(timer)
}
