import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { isAbsolute, resolve, sep } from 'node:path'
import { ensureCosmicHermesProfile, hermesEnv } from './hermes-profile'

/** The few lines of the Agent Client Protocol (JSON-RPC over stdio) that Xomni needs to talk to an agent such as `hermes acp`. */
export interface AcpChild { stdin: { write: (s: string) => unknown; end?: () => unknown }; stdout: { on: (e: 'data', f: (b: Buffer | string) => void) => unknown }; kill: () => unknown; on: (e: 'exit' | 'error', f: () => void) => unknown }
export interface AcpOptions {
  spawn?: () => AcpChild
  /** Seconds one prompt may take. */
  timeoutMs?: number
  /** Called for each piece of the agent's answer as it streams. */
  onChunk?: (text: string) => void
  /** Folders the agent may start in; default the system temp folder (the agent has no project to edit). */
  cwd?: string
  /** Optional Freelancer project workspace path (used as cwd when provided). */
  workspacePath?: string
  /** Enables fs/terminal capabilities and workspace-scoped permissions for authorized Freelancer coding sessions. */
  codingSession?: boolean
  /** Override clientCapabilities explicitly when needed. */
  capabilities?: { fs?: { readTextFile?: boolean; writeTextFile?: boolean }; terminal?: boolean }
  /** Extra environment variables for the spawned ACP child. */
  env?: NodeJS.ProcessEnv
  /** Every permission the agent asks for (run a command, edit a file) is refused unless this returns true; the default refuses all. */
  allow?: (what: string, params?: Record<string, unknown>) => boolean
  /** Extra MCP servers the agent session should have (the cosmic-card server is already in Hermes' own config). */
  mcpServers?: unknown[]
}
export const defaultSpawn = (opts?: { cwd?: string; env?: NodeJS.ProcessEnv }): AcpChild => {
  ensureCosmicHermesProfile()
  return spawn('hermes', ['acp'], {
    stdio: 'pipe',
    ...(opts?.cwd ? { cwd: opts.cwd } : {}),
    env: { ...hermesEnv(), ...(opts?.env ?? {}) }
  }) as unknown as ChildProcessWithoutNullStreams as AcpChild
}

const DANGEROUS_CMD_RE = /(?:^|\s)(?:sudo|mkfs|dd\s+if=|shutdown|reboot|poweroff)\b|\brm\s+-[a-z]*r[a-z]*f\s+\/(?:\s|$)/i

/** Allows read/edit/test/command permissions strictly scoped inside the coding workspace (refuses sudo or out-of-workspace paths). */
export function isScopedCodingPermissionAllowed(tool: string, params: Record<string, unknown> | undefined, workspaceRoot: string): boolean {
  if (DANGEROUS_CMD_RE.test(tool)) return false
  const root = resolve(workspaceRoot)
  if (!root || root === '/' || root === '/tmp') return false
  const tc = params?.toolCall as { locations?: Array<{ path?: string }>; rawInput?: Record<string, unknown> } | undefined
  const paths: string[] = []
  for (const loc of tc?.locations ?? []) if (typeof loc?.path === 'string') paths.push(loc.path)
  for (const k of ['path', 'file_path', 'filePath', 'target', 'cwd']) {
    const v = tc?.rawInput?.[k]
    if (typeof v === 'string' && v.trim()) paths.push(v.trim())
  }
  const cmd = tc?.rawInput?.command
  if (typeof cmd === 'string' && DANGEROUS_CMD_RE.test(cmd)) return false
  for (const p of paths) {
    const abs = isAbsolute(p) ? resolve(p) : resolve(root, p)
    if (abs !== root && !abs.startsWith(root + sep)) return false
  }
  return true
}

/** One question to an ACP agent: start it, `initialize`, `session/new`, `session/prompt`, collect the streamed answer, stop it. Permission requests are refused (read-only by default). */
export function askAcp(message: string, o: AcpOptions = {}): Promise<{ text: string; stopReason: string; refused: string[] }> {
  return new Promise((resolvePromise, reject) => {
    const rawCwd = (o.cwd ?? o.workspacePath ?? '').trim()
    const cwd = rawCwd || '/tmp'
    const coding = o.codingSession === true && cwd !== '/tmp' && cwd !== '/'
    const fsCaps = o.capabilities?.fs ?? (coding ? { readTextFile: true, writeTextFile: true } : { readTextFile: false, writeTextFile: false })
    const termCap = o.capabilities?.terminal ?? coding
    const child = (o.spawn ?? (() => defaultSpawn({ cwd, env: o.env })))(); let buf = ''; let id = 0; let text = ''; let done = false; const refused: string[] = []
    const pending = new Map<number, (r: { result?: unknown; error?: { message?: string; data?: { details?: string } } }) => void>()
    const finish = (err: Error | null, stopReason = 'end_turn'): void => { if (done) return; done = true; clearTimeout(timer); try { child.kill() } catch { /* already gone */ } err ? reject(err) : resolvePromise({ text: text.trim(), stopReason, refused }) }
    const send = (obj: unknown): void => { child.stdin.write(`${JSON.stringify(obj)}\n`) }
    const call = (method: string, params: unknown): Promise<unknown> => new Promise((res, rej) => { const n = ++id; pending.set(n, (r) => (r.error ? rej(new Error(`${r.error.message ?? `${method} failed`}${r.error.data?.details ? `: ${String(r.error.data.details).slice(0, 200)}` : ''}`)) : res(r.result))); send({ jsonrpc: '2.0', id: n, method, params }) })
    const timer = setTimeout(() => finish(new Error('The agent did not answer in time.')), o.timeoutMs ?? 120_000)
    child.on('error', () => finish(new Error('Could not start the agent.'))); child.on('exit', () => finish(done ? null : new Error('The agent stopped before it answered.')))
    child.stdout.on('data', (b) => {
      buf += String(b)
      for (let at = buf.indexOf('\n'); at >= 0; at = buf.indexOf('\n')) {
        const line = buf.slice(0, at).trim(); buf = buf.slice(at + 1); if (!line) continue
        let m: { id?: number; method?: string; params?: Record<string, unknown>; result?: unknown; error?: { message?: string; data?: { details?: string } } }
        try { m = JSON.parse(line) } catch { continue }
        if (m.method === 'session/update') {
          const u = m.params?.update as { sessionUpdate?: string; content?: { type?: string; text?: string } } | undefined
          if (u?.sessionUpdate === 'agent_message_chunk' && u.content?.type === 'text' && u.content.text) { text += u.content.text; o.onChunk?.(u.content.text) }
        } else if (m.method === 'session/request_permission' && m.id !== undefined) {
          const tool = String((m.params?.toolCall as { title?: string } | undefined)?.title ?? 'an action'); const opts = (m.params?.options as Array<{ optionId: string; kind?: string }> | undefined) ?? []
          const yes = o.allow ? o.allow(tool, m.params) === true : (coding && isScopedCodingPermissionAllowed(tool, m.params, cwd))
          if (!yes) refused.push(tool)
          const pick = opts.find((p) => (yes ? /^allow/.test(p.kind ?? '') : /^reject/.test(p.kind ?? '')))
          send({ jsonrpc: '2.0', id: m.id, result: { outcome: pick ? { outcome: 'selected', optionId: pick.optionId } : { outcome: 'cancelled' } } })
        } else if (m.method && m.id !== undefined) send({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Not supported by this client.' } })
        else if (m.id !== undefined) { pending.get(m.id)?.(m); pending.delete(m.id) }
      }
    })
    void (async () => {
      try {
        await call('initialize', { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: Boolean(fsCaps.readTextFile), writeTextFile: Boolean(fsCaps.writeTextFile) }, terminal: Boolean(termCap) }, clientInfo: { name: 'cosmic-xomni', version: '1.0.0' } })
        const s = (await call('session/new', { cwd, mcpServers: o.mcpServers ?? [] })) as { sessionId?: string }
        if (!s.sessionId) throw new Error('The agent gave no session.')
        const r = (await call('session/prompt', { sessionId: s.sessionId, prompt: [{ type: 'text', text: message }] })) as { stopReason?: string }
        finish(null, r.stopReason ?? 'end_turn')
      } catch (e) { finish(e instanceof Error ? e : new Error(String(e))) }
    })()
  })
}
