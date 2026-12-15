import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'
import { CUA_ALLOWED_TOOLS, callCuaTool, ensureCuaDaemon } from '../../src/main/card-control/tools/cua-runner'

describe('cua-runner', () => {
  it('allows all required desktop, browser, and session tools and blocks unsafe tools', async () => {
    for (const tool of [
      'run_steps', 'move_cursor', 'right_click', 'drag', 'set_value',
      'browser_prepare', 'browser_navigate', 'browser_click', 'browser_type', 'get_browser_state',
      'invoke_menu', 'start_session', 'end_session', 'zoom', 'verify_state'
    ]) {
      expect(CUA_ALLOWED_TOOLS.has(tool)).toBe(true)
    }
    await expect(callCuaTool('kill_app', { pid: 1 })).rejects.toThrow('Unsupported')
  })

  it('re-checks status loop after spawning cua-driver serve', async () => {
    let checks = 0
    const spawnFn = vi.fn(() => ({ unref: vi.fn() }))
    const res = await ensureCuaDaemon('/usr/local/bin/cua-driver', {
      execFileAsync: async () => {
        checks++
        if (checks < 3) throw new Error('not ready')
        return { stdout: 'running', stderr: '' }
      },
      spawnFn: spawnFn as never,
      sleep: async () => undefined
    })

    expect(res).toEqual({ ok: true, bin: '/usr/local/bin/cua-driver' })
    expect(spawnFn).toHaveBeenCalledWith('/usr/local/bin/cua-driver', ['serve'], expect.objectContaining({ detached: true }))
    expect(checks).toBe(3)

    const fail = await ensureCuaDaemon('/usr/local/bin/cua-driver', {
      execFileAsync: async () => { throw new Error('still down') },
      spawnFn: spawnFn as never,
      sleep: async () => undefined
    })
    expect(fail.ok).toBe(false)
    expect(fail.error).toContain('did not respond')
  })

  it('returns ok:false instead of an unhandled ENOENT when the binary is missing', async () => {
    // Real spawn() of a missing binary does not throw synchronously — it emits
    // an async 'error' event. ensureCuaDaemon must capture it, not leak it.
    const child = Object.assign(new EventEmitter(), { unref: vi.fn() })
    const res = await ensureCuaDaemon('cua-driver', {
      execFileAsync: async () => { throw new Error('status failed') },
      spawnFn: (() => { setTimeout(() => child.emit('error', new Error('spawn cua-driver ENOENT')), 0); return child }) as never,
      // Real sleep yields to the event loop, letting the async 'error' land.
      sleep: async () => { await new Promise((r) => setTimeout(r, 1)) }
    })
    expect(res.ok).toBe(false)
    expect(res.error).toContain('ENOENT')
  })

  it('passes --screenshot-out-file to cua-driver call when screenshot_out_file is provided', async () => {
    const cliCalls: string[][] = []
    const res = await callCuaTool('get_desktop_state', { screenshot_out_file: '/tmp/shot.png' }, {
      findDriver: () => '/tmp/cua-driver',
      execFileAsync: async (_bin, args) => {
        cliCalls.push(args)
        if (args[0] === 'status') return { stdout: 'ok', stderr: '' }
        return { stdout: JSON.stringify({ display: '1920x1080' }), stderr: '' }
      }
    })

    expect(res.ok).toBe(true)
    expect(res.screenshotPath).toBe('/tmp/shot.png')
    expect(cliCalls[1]).toEqual(['call', 'get_desktop_state', '{}', '--screenshot-out-file', '/tmp/shot.png'])
  })
})
