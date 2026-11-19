import { mkdir, readFile } from 'node:fs/promises'
import { BrowserWindow } from 'electron'
import { dirname, join } from 'node:path'
import { IpcChannels, type NaukriResult } from '../../shared/ipc-contract'
import { parseSearch } from '../../All-Scrapping/suites-collection/jobportals-scrapper/job-engine'
import { atomicWriteFile } from '../storage/atomic-write'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { createApplyController } from './apply-controller'
import { readResumes } from './resume-files'
import { createBrowserHttp, partitionForTab } from '../website-scrapers'
import type { Draft } from '../../All-Scrapping/suites-collection/jobportals-scrapper/naukri'
import { createAutoRunner, createNaukriAgent, createNaukriService, createPersonStore, type ChatMessage, type NaukriService } from '../../All-Scrapping/suites-collection/jobportals-scrapper/naukri'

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
  const notify = (): void => BrowserWindow.getAllWindows().forEach((w) => { if (!w.isDestroyed()) w.webContents.send(IpcChannels.NaukriChanged) })
  const http = createBrowserHttp(() => partitionForTab(userData, 'naukri', 'persist:scraper-naukri'))
  const service: NaukriService = createNaukriService({ http, io, parse: parseSearch, log: (m, meta) => log.info(m, meta), onChange: () => notify() })
  const years = async (): Promise<number> => { try { return Number((JSON.parse((await io.read('job-profile.json')) ?? '') as { match?: { experienceYears?: number } }).match?.experienceYears ?? 0) } catch { return 0 } }
  const person = createPersonStore({ io, resumes: () => readResumes(userData), years })
  let resumeCache = ''
  const resumeText = async (): Promise<string> => (resumeCache = (await readResumes(userData))[0]?.text ?? '')
  const autoRef: { current: { status: () => Promise<{ queue: string[]; nextAt: string | null; stopped: string | null }>; reset: () => Promise<void> } | null } = { current: null }
  const agent = createNaukriAgent({ auto: { status: () => autoRef.current!.status(), reset: () => autoRef.current!.reset() }, state: () => service.state(), run: () => service.run('manual'), saveSettings: (p) => service.saveSettings(p), ask: ai?.chat, years, person: () => person.get(), setAnswer: (k, v) => person.setAnswer(k, v), resumeText })
  const askAnswer = ai ? async (label: string, options: string[]): Promise<string | null> => ai.chat([
    { role: 'system', content: `Answer one job-application question for the person, using ONLY their resume and saved answers below. Reply with the answer alone (max 200 characters)${options.length ? ', exactly one of the offered options' : ''}. If the resume does not say, reply UNKNOWN.\nSaved answers: ${JSON.stringify((await person.get()).answers)}\nResume:\n${(resumeCache || (await resumeText())).slice(0, 5000)}` },
    { role: 'user', content: `${label}${options.length ? `\nOptions: ${options.join(' | ')}` : ''}` }]) : undefined
  const apply = createApplyController({ userData, service, io, person: () => person.get(), askAnswer })
  const auto = createAutoRunner({ state: () => service.state(), years, room: (k) => service.applyRoom(k), applyOne: apply.applyOne, io, onChange: () => notify() })
  autoRef.current = auto
  const timer = setInterval(() => { void auto.tick().catch((e) => log.warn('naukri auto failed', { error: String(e) })); void service.tick().catch((e) => log.warn('naukri tick failed', { error: String(e) })) }, 60_000)
  handleInvoke(IpcChannels.NaukriState, () => reply(() => service.state()))
  handleInvoke(IpcChannels.NaukriRun, () => reply(() => service.run('manual')))
  handleInvoke(IpcChannels.NaukriMarkApplied, (p: { key?: string; applied?: boolean }) => reply(async () => { await service.markApplied(String(p?.key ?? ''), p?.applied !== false); return null }))
  handleInvoke(IpcChannels.NaukriAgent, (p: { message?: string; history?: Array<{ role: 'user' | 'agent'; text: string }> }) => reply(() => agent(String(p?.message ?? ''), Array.isArray(p?.history) ? p.history : [])))
  handleInvoke(IpcChannels.NaukriApplyOpen, (key: string) => reply(() => apply.open(String(key))))
  handleInvoke(IpcChannels.NaukriApplyPress, (key: string) => reply(() => apply.press(String(key))))
  handleInvoke(IpcChannels.NaukriApplyDraft, () => reply(() => apply.draft()))
  handleInvoke(IpcChannels.NaukriApplyFill, (p: { drafts?: Draft[] }) => reply(() => apply.fill(Array.isArray(p?.drafts) ? p.drafts : [])))
  handleInvoke(IpcChannels.NaukriAutoStatus, () => reply(() => auto.status()))
  handleInvoke(IpcChannels.NaukriAutoReset, () => reply(async () => { await auto.reset(); return null }))
  handleInvoke(IpcChannels.NaukriApplyClose, () => reply(async () => { apply.close(); return null }))
  handleInvoke(IpcChannels.NaukriPerson, () => reply(() => person.get()))
  handleInvoke(IpcChannels.NaukriRefreshPerson, () => reply(() => person.refresh()))
  handleInvoke(IpcChannels.NaukriSetAnswer, (p: { label?: string; value?: string | null }) => reply(() => person.setAnswer(String(p?.label ?? ''), p?.value ?? null)))
  handleInvoke(IpcChannels.NaukriSaveSettings, (patch: Record<string, unknown>) => reply(() => service.saveSettings(patch ?? {})))
  if (process.env.COSMIC_JOB_RUN === 'naukri') void service.run('manual').catch((e) => log.warn('naukri run failed', { error: String(e) }))
  return () => clearInterval(timer)
}
