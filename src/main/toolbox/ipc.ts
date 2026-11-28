import { IpcChannels } from '../../shared/ipc-contract'
import { TOOL_KEYS, type ToolKey } from './settings'
import { handleInvoke } from '../ipc/handle'
import { app } from 'electron'
import { join } from 'node:path'
import { buildPolicy, callAction, createDispatcher, createTokenStore, githubGateway, KNOWN_ACTIONS, gatewayRunning, imageReady, stopGateway, ensureGateway, type DockerDeps } from './connector'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { workPath, workRoot } from '../work-folder'
import { createUpdater, REPOS, scanDownload, type UpdateState } from './updater'
import type { SourceAction, SourceView } from '../../shared/toolbox'
import { refreshCatalogs } from './refresh'
import type { Toolbox } from './index'

/** The Toolbox screens of a card: switches, the two lists (search), the connector's state and the list download. */
async function osCipher(): Promise<{ encrypt: (p: string) => string; decrypt: (c: string) => string }> {
  const { safeStorage } = await import('electron')
  return { encrypt: (p) => { if (!safeStorage.isEncryptionAvailable()) throw new Error('This computer has no secure key storage, so the token was not saved.'); return safeStorage.encryptString(p).toString('base64') }, decrypt: (c) => safeStorage.decryptString(Buffer.from(c, 'base64')) }
}
const run = promisify(execFile)
export function registerToolboxIpc(tb: () => Toolbox): void {
  const dockerDeps = (): DockerDeps => ({ docker: async (a) => (await run('docker', a, { timeout: 600_000 })).stdout, dataDir: join(workRoot(app.getPath('userData')), '10-opensource', 'toolbox-sources', 'gateway-data'), image: 'cosmic-open-connector:current' })
  let tokens: ReturnType<typeof createTokenStore> | null = null
  const store = async (): Promise<ReturnType<typeof createTokenStore>> => { if (!tokens) { const c = await osCipher(); tokens = createTokenStore(join(app.getPath('userData'), 'toolbox', 'github.token'), c) } return tokens }
  const attach = async (): Promise<void> => {
    const t = tb(); if (t.connector) return; const ts = await store(); const gw = githubGateway(() => ts.get())
    const github = (req: { provider: string; operation: string; input: Record<string, unknown> }) => { const s = t.settings(); return callAction(gw, buildPolicy({ ...s, enabled: true, tools: { ...s.tools, connector: true } }), req, () => undefined) } // the card's own switch was checked by the tool
    t.connector = createDispatcher({ docker: dockerDeps(), settings: () => ({ ...t.settings(), enabled: true, tools: { ...t.settings().tools, connector: true } }), github })
  }
  const updater = createUpdater({
    quarantineDir: workPath(app.getPath('userData'), '10-opensource/_quarantine'), liveDir: join(workRoot(app.getPath('userData')), '10-opensource', 'toolbox-sources'), dataDir: join(app.getPath('userData'), 'toolbox'),
    git: async (args, cwd) => (await run('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'protocol.file.allow=never', ...args], { cwd, timeout: 180_000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })).stdout,
    scan: scanDownload,
    toolbox: tb
  })
  const view = (s: UpdateState): SourceView => ({ name: s.name, sha: s.sha, checkedAt: s.checkedAt, status: s.status, inUseSha: s.inUseSha, risk: s.review.risk, summary: s.review.summary, needsLicenseConfirm: s.review.needsLicenseConfirm, ok: s.report.ok, items: s.report.items })
  handleInvoke(IpcChannels.CollectionsToolboxUpdate, async (r: unknown) => {
    try {
      const q = r as SourceAction; const name = REPOS.find((x) => x.name === q?.name)?.name
      if (q?.action === 'check' && name) await updater.check(name)
      else if (q?.action === 'approve' && name) { const a = updater.approve(name, { confirmLicense: q.confirmLicense === true }); if (!a.ok) return { ok: false as const, error: a.error } }
      else if (q?.action === 'rollback' && name) { const a = updater.rollback(name); if (!a.ok) return { ok: false as const, error: a.error } }
      return { ok: true as const, value: updater.states().map(view) }
    } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } }
  })
  handleInvoke(IpcChannels.CollectionsToolboxGateway, async (r: unknown) => {
    try {
      const a = (r as { action?: string })?.action; const d = dockerDeps()
      if (a === 'start') { const u = await ensureGateway(d); if (!u.ok) return { ok: false as const, error: u.error === 'not_installed' ? 'The gateway image is not built yet. Download and check open-connector, approve it, then build.' : u.error === 'no_docker' ? 'Docker is not available.' : 'The gateway did not start.' } }
      else if (a === 'stop') await stopGateway(d)
      else if (a === 'build') {
        const cur = updater.states().find((x) => x.name === 'open-connector'); if (!cur?.inUseSha) return { ok: false as const, error: 'Approve a checked open-connector download first.' }
        const dir = join(workRoot(app.getPath('userData')), '10-opensource', 'toolbox-sources', `open-connector-${cur.inUseSha.slice(0, 12)}`)
        await d.docker(['build', '-f', 'docker/Dockerfile', '-t', d.image, dir])
      }
      return { ok: true as const, value: { image: await imageReady(d).catch(() => false), running: await gatewayRunning(d).catch(() => false) } }
    } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message.slice(0, 300) : String(e) } }
  })
  handleInvoke(IpcChannels.CollectionsToolboxToken, async (r: unknown) => {
    try { const q = r as { token?: string; clear?: boolean }; const ts = await store(); if (q?.clear) ts.clear(); else if (typeof q?.token === 'string') ts.set(q.token); await attach(); return { ok: true as const, value: { tokenSaved: ts.has() } } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } }
  })
  void attach().catch(() => undefined)
  handleInvoke(IpcChannels.CollectionsToolboxView, (k: unknown) => ({ ok: true as const, value: tb().view(typeof k === 'string' ? k : undefined) }))
  handleInvoke(IpcChannels.CollectionsToolboxRefresh, async () => ({ ok: true as const, value: await refreshCatalogs(tb()) }))
  handleInvoke(IpcChannels.CollectionsToolboxSet, (r: unknown) => {
    const q = r as { cardKey?: string; key?: string; on?: boolean }
    if (!q?.cardKey || !TOOL_KEYS.includes(q.key as ToolKey)) return { ok: false as const, error: 'Unknown tool.' }
    tb().setCardTool(String(q.cardKey).slice(0, 200), q.key as ToolKey, q.on === true); return { ok: true as const, value: tb().view(String(q.cardKey)) }
  })
  handleInvoke(IpcChannels.CollectionsToolboxSearch, (r: unknown) => {
    const q = r as { kind?: string; query?: string; category?: string; offset?: number; limit?: number; auth?: string; official?: boolean; runs?: string; language?: string; https?: boolean }
    const kind = q?.kind === 'mcp' || q?.kind === 'connector' ? q.kind : 'api'; const t = (v: unknown, n: number): string | undefined => (typeof v === 'string' && v ? v.slice(0, n) : undefined)
    return { ok: true as const, value: tb().browse(kind, { query: String(q?.query ?? '').slice(0, 200), category: t(q?.category, 80), offset: Number(q?.offset) || 0, limit: Number(q?.limit) || 40, auth: t(q?.auth, 20), official: q?.official === true, runs: t(q?.runs, 10), language: t(q?.language, 20), https: q?.https === true }) }
  })
  handleInvoke(IpcChannels.CollectionsToolboxConnectors, async () => ({ ok: true as const, value: { installed: true, gateway: { image: await imageReady(dockerDeps()).catch(() => false), running: await gatewayRunning(dockerDeps()).catch(() => false) }, tokenSaved: (await store()).has(), actions: KNOWN_ACTIONS.map((a) => ({ ...a })) } }))
}
