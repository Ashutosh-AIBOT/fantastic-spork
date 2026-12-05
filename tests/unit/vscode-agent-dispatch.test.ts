import { EventEmitter } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cuaCoordinator } from '../../src/main/card-control/cua-coordinator'
import { dispatchToVsCodeAgent } from '../../src/main/card-control/tools/vscode-agent-dispatch'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
  vi.restoreAllMocks()
})

function makeFakeChild(pid = 4321, autoExitCode: number | null = 0) {
  const child = new EventEmitter() as EventEmitter & {
    pid: number
    stdout: EventEmitter
    stderr: EventEmitter
    unref: ReturnType<typeof vi.fn>
    kill: ReturnType<typeof vi.fn>
  }
  child.pid = pid
  child.stdout = new EventEmitter()
  child.stderr = new EventEmitter()
  child.unref = vi.fn()
  child.kill = vi.fn()
  if (autoExitCode !== null) {
    setTimeout(() => {
      child.stdout.emit('data', Buffer.from('{"type":"done"}\n'))
      child.emit('close', autoExitCode)
    }, 20)
  }
  return child
}

describe('dispatchToVsCodeAgent', () => {
  it('registers scoped MCP for hermes & opencode and dispatches async opencode run with callback instruction', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'oc-ws-'))
    temps.push(ws)
    const regCalls: Array<[string, string | undefined, string | undefined]> = []
    const spawnCalls: Array<{ cmd: string; args: string[]; cwd?: string }> = []
    const onComplete = vi.fn()

    const res = await dispatchToVsCodeAgent({
      cardId: 'proj-free-oc',
      workspacePath: ws,
      prompt: 'Implement login form',
      vscodeAgent: 'opencode',
      controller: 'Hermes',
      stepId: 'step_1',
      personId: 'vp-person-ashutosh',
      onComplete
    }, {
      ensureHermesProfile: () => '/tmp/hermes-cosmic',
      registerMcp: vi.fn(async (agent, personId, cardId) => {
        regCalls.push([agent, personId, cardId])
        return {} as never
      }),
      spawnFn: ((cmd: string, args: string[], opts?: { cwd?: string }) => {
        spawnCalls.push({ cmd, args, cwd: opts?.cwd })
        return makeFakeChild(cmd === 'code' ? 111 : 222, cmd === 'code' ? null : 0) as never
      }) as never,
      opencodeBin: '/usr/bin/opencode',
      sleep: async () => undefined,
      spawnCheckMs: 5,
      headless: true
    })

    expect(res.ok).toBe(true)
    expect(res.mode).toBe('async_spawn')
    expect(res.pid).toBe(222)
    expect(res.mcpRegistered).toEqual({ opencode: true, hermes: true })
    expect(regCalls).toEqual([
      ['hermes', 'vp-person-ashutosh', 'proj-free-oc'],
      ['opencode', 'vp-person-ashutosh', 'proj-free-oc'],
      ['agy', 'vp-person-ashutosh', 'proj-free-oc']
    ])
    expect(spawnCalls[0]?.cmd).toBe('/usr/bin/opencode')
    expect(spawnCalls[0]?.cwd).toBe(ws)
    expect(spawnCalls[0]?.args.slice(0, 6)).toEqual(['run', '--format', 'json', '--auto', '--session', 'cosmic-proj-free-oc'])
    expect(spawnCalls[0]?.args[6]).toContain('freelancer_step_report')
    expect(spawnCalls[0]?.args[6]).toContain('stepId="step_1"')

    await new Promise((r) => setTimeout(r, 40))
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ exitCode: 0 }))
    expect(cuaCoordinator.getState().a2aFeed[0]?.message).toContain('OpenCode exited')
  })

  it('returns error cleanly if opencode fails to spawn immediately', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'oc-err-'))
    temps.push(ws)
    const res = await dispatchToVsCodeAgent({
      cardId: 'proj-free-err',
      workspacePath: ws,
      prompt: 'Fix test',
      vscodeAgent: 'opencode',
      controller: 'Xomni'
    }, {
      ensureHermesProfile: () => '/tmp/hermes-cosmic',
      registerMcp: vi.fn(async () => ({} as never)),
      spawnFn: ((cmd: string) => {
        const c = makeFakeChild(10, null)
        if (cmd !== 'code') setTimeout(() => c.emit('error', new Error('ENOENT opencode')), 1)
        return c as never
      }) as never,
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      spawnCheckMs: 15,
      headless: true
    })
    expect(res.ok).toBe(false)
    expect(res.error).toContain('ENOENT')
  })

  it('antigravity mode enables kwin-capture, falls back to --ozone-platform=x11, and drives Command Palette + clipboard', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'agy-ws-'))
    temps.push(ws)
    const cuaCalls: Array<[string, Record<string, unknown>]> = []
    const spawnCalls: Array<{ cmd: string; args: string[] }> = []
    let listCount = 0

    const res = await dispatchToVsCodeAgent({
      cardId: 'proj-free-agy',
      workspacePath: ws,
      prompt: 'Build TicTacToe UI',
      vscodeAgent: 'antigravity',
      controller: 'OpenClaw',
      stepId: 'step_2'
    }, {
      ensureHermesProfile: () => '/tmp/hermes-cosmic',
      registerMcp: vi.fn(async () => ({} as never)),
      enableKwin: vi.fn(async () => true),
      spawnFn: ((cmd: string, args: string[]) => {
        spawnCalls.push({ cmd, args })
        return makeFakeChild(999, null) as never
      }) as never,
      callCua: vi.fn(async (tool, args) => {
        cuaCalls.push([tool, args ?? {}])
        if (tool === 'list_windows') {
          listCount++
          if (listCount === 1) return { ok: true, tool, result: [] }
          return { ok: true, tool, result: [{ pid: 777, title: `antigravity - ${ws}` }] }
        }
        return { ok: true, tool }
      }) as never,
      sleep: async () => undefined
    })

    expect(res.ok).toBe(true)
    expect(res.mode).toBe('cua_antigravity')
    expect(spawnCalls[0]?.args).toEqual([ws])
    expect(cuaCalls.map((c) => c[0])).toEqual([
      'list_windows', 'list_windows', 'bring_to_front', 'hotkey', 'type_text', 'press_key', 'clipboard_write', 'hotkey', 'press_key'
    ])
    expect(cuaCalls.find((c) => c[0] === 'type_text')?.[1]).toMatchObject({ text: 'antigravity.startNewConversation' })
    expect(String(cuaCalls.find((c) => c[0] === 'clipboard_write')?.[1]?.text)).toContain('freelancer_step_report')
  })

  it('kate (default codeBin): opens the Terminal tool view (F7) and types the agent command, instead of relying on a VS Code task runner', async () => {
    vi.stubEnv('DISPLAY', ':0')
    const ws = mkdtempSync(join(tmpdir(), 'kate-ws-'))
    temps.push(ws)
    const cuaCalls: Array<[string, Record<string, unknown>]> = []
    const spawnCalls: Array<{ cmd: string; args: string[] }> = []

    const res = await dispatchToVsCodeAgent({
      cardId: 'proj-free-kate',
      workspacePath: ws,
      prompt: 'Build TicTacToe UI',
      vscodeAgent: 'opencode',
      controller: 'Hermes',
      stepId: 'step_3'
    }, {
      ensureHermesProfile: () => '/tmp/hermes-cosmic',
      registerMcp: vi.fn(async () => ({} as never)),
      spawnFn: ((cmd: string, args: string[]) => {
        spawnCalls.push({ cmd, args })
        return makeFakeChild(555, null) as never
      }) as never,
      callCua: vi.fn(async (tool, args) => {
        cuaCalls.push([tool, args ?? {}])
        if (tool === 'list_windows') return { ok: true, tool, result: [{ pid: 888, title: `kate - ${ws}` }] }
        return { ok: true, tool }
      }) as never,
      opencodeBin: '/usr/bin/opencode',
      sleep: async () => undefined,
      spawnCheckMs: 5
    })
    vi.unstubAllEnvs()

    expect(res.ok).toBe(true)
    expect(res.mode).toBe('vscode_opencode_visible')
    expect(spawnCalls[0]?.cmd).toBe('kate')
    expect(spawnCalls[0]?.args).toEqual([ws])
    expect(cuaCalls.map((c) => c[0])).toEqual(['list_windows', 'bring_to_front', 'press_key', 'type_text', 'press_key'])
    expect(cuaCalls.find((c) => c[0] === 'press_key')?.[1]).toMatchObject({ key: 'F7' })
    const typed = String(cuaCalls.find((c) => c[0] === 'type_text')?.[1]?.text)
    expect(typed).toContain('/usr/bin/opencode')
    expect(typed).toContain('--session cosmic-proj-free-kate')
  })
})
