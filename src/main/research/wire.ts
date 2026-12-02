import { app, BrowserWindow } from 'electron'
import { lookup } from 'node:dns/promises'
import type { DatabaseSync } from 'node:sqlite'
import { IpcChannels } from '../../shared/ipc-contract'
import type { AgentScope, ModeRunner } from '../../shared/contracts/collections'
import { handleInvoke } from '../ipc/handle'
import { appToolbox, registerToolboxIpc } from '../toolbox'
import { appKeys } from '../keys'
import { appKnowledge } from '../knowledge'
import { ResearchGate } from '../knowledge/research-gate'
import { guarded, pickProvider } from './search'
import { createResearch, setAppResearch } from './engine'
import { createModeRunner, loopDepsFor, type ModePorts } from './modes'
import { noteResearch } from '../report-centre'
import type { Msg } from './loop'
import type { PageDeps } from './read-page'

/** One polite request for the page reader: no redirects followed (the reader checks each hop), a clear User-Agent, a time limit and a byte limit. */
export const pageDeps: PageDeps = {
  resolve: async (host) => (await lookup(host, { all: true })).map((a) => a.address),
  async get(url, o) {
    const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 15_000); o.signal?.addEventListener('abort', () => ac.abort(), { once: true })
    try {
      const r = await fetch(url, { redirect: 'manual', signal: ac.signal, headers: { 'user-agent': 'CosmicBrowser-Research/1.0 (personal, read-only)', accept: 'text/html,text/plain,application/xhtml+xml' } })
      const reader = r.body?.getReader(); const chunks: Uint8Array[] = []; let n = 0; let truncated = false
      while (reader) { const { done, value } = await reader.read(); if (done) break; n += value.length; chunks.push(value); if (n >= o.maxBytes) { truncated = true; await reader.cancel(); break } }
      return { status: r.status, location: r.headers.get('location'), contentType: r.headers.get('content-type') ?? '', text: Buffer.concat(chunks).subarray(0, o.maxBytes).toString('utf8'), truncated }
    } finally { clearTimeout(timer) }
  }
}

/** Builds the research engine for the app's agents: the model through the AI pool, facts from the knowledge store, the toolbox finders, pages. Also answers the cancel call and broadcasts progress to the window. */
export function wireResearch(o: { db: DatabaseSync; chat: (m: Msg[], maxTokens: number) => Promise<string | null>; evidence: (scope: AgentScope, id: string, q: string) => Promise<string>; save?: ModePorts['save']; privateWords?: () => readonly string[]; askAgent?: ModePorts['askAgent'] }): ModeRunner {
  const ports: ModePorts = {
    chat: async (m, signal) => { const t = await Promise.race([o.chat(m, 900), new Promise<never>((_r, rej) => signal.addEventListener('abort', () => rej(new Error('aborted')), { once: true }))]); if (!t) throw new Error('No model answered.'); return t },
    evidence: o.evidence, toolbox: () => appToolbox(app.getPath('userData')), page: pageDeps, save: o.save, askAgent: o.askAgent,
    researchGate: new ResearchGate({
      knowledge: {
        evidence: async (n, q, l) => (appKnowledge() ? appKnowledge()!.evidence(n, q, l) : { text: '', hits: [] }),
        get store() { return appKnowledge()?.store as NonNullable<ReturnType<typeof appKnowledge>>['store'] }
      }
    }),
    search: () => { const k = appKeys(); if (!k) return null; const p = pickProvider((n) => { const v = k.listService(n)[0]; return v ? k.serviceSecret(v.id, n) : null }); return p ? guarded(p, () => o.privateWords?.() ?? [], () => undefined) : null }
  }
  const engine = createResearch(o.db, (ctx) => loopDepsFor(ports, ctx)); engine.jobs.markInterrupted(); setAppResearch(engine)
  engine.events.on((e) => { if (e.state === 'done' || e.state === 'partial' || e.state === 'failed') noteResearch(engine.jobs.get(e.jobId)); for (const w of BrowserWindow.getAllWindows()) { if (!w.isDestroyed()) w.webContents.send(IpcChannels.CollectionsResearchProgress, e) } })
  registerToolboxIpc(() => appToolbox(app.getPath('userData')))
  handleInvoke(IpcChannels.CollectionsResearchCancel, (jobId: unknown) => ({ ok: true as const, value: engine.cancel(String(jobId)) }))
  return createModeRunner(ports, engine)
}
