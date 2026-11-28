import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'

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
  /** Every permission the agent asks for (run a command, edit a file) is refused unless this returns true; the default refuses all. */
  allow?: (what: string) => boolean
  /** Extra MCP servers the agent session should have (the cosmic-card server is already in Hermes' own config). */
  mcpServers?: unknown[]
}
export const defaultSpawn = (): AcpChild => spawn('hermes', ['acp'], { stdio: 'pipe' }) as unknown as ChildProcessWithoutNullStreams as AcpChild

/** One question to an ACP agent: start it, `initialize`, `session/new`, `session/prompt`, collect the streamed answer, stop it. Permission requests are refused (read-only by default). */
export function askAcp(message: string, o: AcpOptions = {}): Promise<{ text: string; stopReason: string; refused: string[] }> {
  return new Promise((resolve, reject) => {
    const child = (o.spawn ?? defaultSpawn)(); let buf = ''; let id = 0; let text = ''; let done = false; const refused: string[] = []
    const pending = new Map<number, (r: { result?: unknown; error?: { message?: string; data?: { details?: string } } }) => void>()
    const finish = (err: Error | null, stopReason = 'end_turn'): void => { if (done) return; done = true; clearTimeout(timer); try { child.kill() } catch { /* already gone */ } err ? reject(err) : resolve({ text: text.trim(), stopReason, refused }) }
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
          const yes = o.allow?.(tool) === true; if (!yes) refused.push(tool)
          const pick = opts.find((p) => (yes ? /^allow/.test(p.kind ?? '') : /^reject/.test(p.kind ?? '')))
          send({ jsonrpc: '2.0', id: m.id, result: { outcome: pick ? { outcome: 'selected', optionId: pick.optionId } : { outcome: 'cancelled' } } })
        } else if (m.method && m.id !== undefined) send({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Not supported by this client.' } }) // file or terminal access is never offered
        else if (m.id !== undefined) { pending.get(m.id)?.(m); pending.delete(m.id) }
      }
    })
    void (async () => {
      try {
        await call('initialize', { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false }, clientInfo: { name: 'cosmic-xomni', version: '1.0.0' } })
        const s = (await call('session/new', { cwd: o.cwd ?? '/tmp', mcpServers: o.mcpServers ?? [] })) as { sessionId?: string }
        if (!s.sessionId) throw new Error('The agent gave no session.')
        const r = (await call('session/prompt', { sessionId: s.sessionId, prompt: [{ type: 'text', text: message }] })) as { stopReason?: string }
        finish(null, r.stopReason ?? 'end_turn')
      } catch (e) { finish(e instanceof Error ? e : new Error(String(e))) }
    })()
  })
}
