import { describe, expect, it } from 'vitest'
import { askAcp, type AcpChild } from '../../src/main/laptop/acp'

/** A fake `hermes acp`: answers each request like a real ACP agent. `permission` makes it ask for a permission during the prompt. */
function fake(opts: { permission?: boolean; die?: boolean } = {}): { child: AcpChild; sent: Array<Record<string, unknown>> } {
  const sent: Array<Record<string, unknown>> = []; let out: (b: string) => void = () => undefined; let onExit: () => void = () => undefined
  const emit = (o: unknown): void => out(`${JSON.stringify(o)}\n`)
  const child: AcpChild = {
    stdin: { write: (s: string) => { const m = JSON.parse(s) as { id?: number; method?: string; result?: unknown; params?: Record<string, unknown> }; sent.push(m as Record<string, unknown>)
      queueMicrotask(() => {
        if (m.method === 'initialize') emit({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: 1, agentCapabilities: {} } })
        else if (m.method === 'session/new') emit({ jsonrpc: '2.0', id: m.id, result: { sessionId: 's1' } })
        else if (m.method === 'session/prompt') {
          if (opts.die) { onExit(); return }
          emit({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 's1', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Hello ' } } } })
          if (opts.permission) emit({ jsonrpc: '2.0', id: 99, method: 'session/request_permission', params: { sessionId: 's1', toolCall: { title: 'run rm -rf' }, options: [{ optionId: 'a', kind: 'allow_once' }, { optionId: 'r', kind: 'reject_once' }] } })
          emit({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 's1', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'world' } } } })
          queueMicrotask(() => emit({ jsonrpc: '2.0', id: m.id, result: { stopReason: 'end_turn' } }))
        }
      }) } },
    stdout: { on: (_e, f) => { out = (s) => f(s) } }, kill: () => undefined, on: (e, f) => { if (e === 'exit') onExit = f }
  }
  return { child, sent }
}
describe('ACP client (Hermes bridge)', () => {
  it('initializes, opens a session, sends the prompt and returns the streamed answer', async () => {
    const f = fake(); const chunks: string[] = []
    const r = await askAcp('how are you', { spawn: () => f.child, onChunk: (c) => chunks.push(c) })
    expect(r).toEqual({ text: 'Hello world', stopReason: 'end_turn', refused: [] }); expect(chunks).toEqual(['Hello ', 'world'])
    expect(f.sent.map((m) => m.method)).toEqual(['initialize', 'session/new', 'session/prompt']); expect((f.sent[0]!.params as { clientCapabilities: { terminal: boolean } }).clientCapabilities.terminal).toBe(false)
    expect((f.sent[2]!.params as { prompt: unknown[] }).prompt).toEqual([{ type: 'text', text: 'how are you' }])
  })
  it('refuses every permission request by default and says what was refused', async () => {
    const f = fake({ permission: true }); const r = await askAcp('x', { spawn: () => f.child })
    expect(r.refused).toEqual(['run rm -rf']); expect(f.sent.find((m) => m.id === 99)).toMatchObject({ result: { outcome: { outcome: 'selected', optionId: 'r' } } })
  })
  it('an agent that stops early or never answers gives a plain error', async () => {
    await expect(askAcp('x', { spawn: () => fake({ die: true }).child })).rejects.toThrow(/stopped/)
    const silent: AcpChild = { stdin: { write: () => undefined }, stdout: { on: () => undefined }, kill: () => undefined, on: () => undefined }
    await expect(askAcp('x', { spawn: () => silent, timeoutMs: 30 })).rejects.toThrow(/in time/)
  })
  it('enables fs/terminal and workspace-scoped permissions for Freelancer coding sessions while blocking sudo/outside paths', async () => {
    const f = fake({ permission: true })
    const r = await askAcp('build app', { spawn: () => f.child, workspacePath: '/tmp/freelancer-ws', codingSession: true })
    const initParams = f.sent[0]!.params as { clientCapabilities: { fs: { readTextFile: boolean; writeTextFile: boolean }; terminal: boolean } }
    expect(initParams.clientCapabilities).toEqual({ fs: { readTextFile: true, writeTextFile: true }, terminal: true })
    expect((f.sent[1]!.params as { cwd: string }).cwd).toBe('/tmp/freelancer-ws')
    expect(r.refused).toEqual([])

    const { isScopedCodingPermissionAllowed } = await import('../../src/main/laptop/acp')
    expect(isScopedCodingPermissionAllowed('edit src/app.ts', { toolCall: { rawInput: { path: 'src/app.ts' } } }, '/tmp/freelancer-ws')).toBe(true)
    expect(isScopedCodingPermissionAllowed('sudo rm -rf /', undefined, '/tmp/freelancer-ws')).toBe(false)
    expect(isScopedCodingPermissionAllowed('edit /etc/passwd', { toolCall: { rawInput: { path: '/etc/passwd' } } }, '/tmp/freelancer-ws')).toBe(false)
  })
  it('treats empty or whitespace workspacePath/cwd as read-only /tmp even when codingSession is true', async () => {
    const f = fake({ permission: true })
    const r = await askAcp('hi', { spawn: () => f.child, workspacePath: '   ', codingSession: true })
    const initParams = f.sent[0]!.params as { clientCapabilities: { fs: { readTextFile: boolean; writeTextFile: boolean }; terminal: boolean } }
    expect(initParams.clientCapabilities).toEqual({ fs: { readTextFile: false, writeTextFile: false }, terminal: false })
    expect((f.sent[1]!.params as { cwd: string }).cwd).toBe('/tmp')
    expect(r.refused).toEqual(['run rm -rf'])
  })
})
