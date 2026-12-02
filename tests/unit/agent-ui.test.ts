import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { agentUiStatus, findBin, PAPERCLIP_VERSION } from '../../src/main/agent-ui'
import { askAgy, askClaudeCode } from '../../src/main/laptop/agent-bridge'

describe('agent pages: up or not, and how to start them', () => {
  it('finds programs in ~/.local/bin and nvm bins (the app PATH often lacks them)', () => {
    const home = mkdtempSync(join(tmpdir(), 'home-'))
    mkdirSync(join(home, '.local', 'bin'), { recursive: true }); writeFileSync(join(home, '.local', 'bin', 'hermes'), '')
    mkdirSync(join(home, '.nvm', 'versions', 'node', 'v24.20.0', 'bin'), { recursive: true }); writeFileSync(join(home, '.nvm', 'versions', 'node', 'v24.20.0', 'bin', 'openclaw'), '')
    expect(findBin('hermes', { PATH: '/nowhere' }, home)).toBe(join(home, '.local', 'bin', 'hermes'))
    expect(findBin('openclaw', { PATH: '/nowhere' }, home)).toMatch(/v24\.20\.0\/bin\/openclaw$/)
    expect(findBin('paperclipai', { PATH: '/nowhere' }, home)).toBeNull()
    rmSync(home, { recursive: true, force: true })
  })
  it('down + installed → the start command; not installed → the pinned install command', async () => {
    const down = vi.fn(async () => { throw new Error('ECONNREFUSED') })
    expect(await agentUiStatus('hermes', down as never, () => '/x/hermes')).toMatchObject({ up: false, installed: true, how: expect.stringContaining('hermes dashboard --host 127.0.0.1 --port 9119') })
    expect(await agentUiStatus('openfang', down as never, () => '/x/openfang')).toMatchObject({ up: false, installed: true, url: 'http://127.0.0.1:4200/', how: 'openfang start' })
    expect(await agentUiStatus('code-server', down as never, () => '/usr/bin/code-server')).toMatchObject({ up: false, installed: true, url: 'http://127.0.0.1:8080/', how: 'code-server --bind-addr 127.0.0.1:8080' })
    expect((await agentUiStatus('code-server', down as never, () => null)).how).toContain('code-server.dev/install.sh')
    expect((await agentUiStatus('paperclip', down as never, () => null)).how).toContain(`paperclipai@${PAPERCLIP_VERSION}`)
    expect((await agentUiStatus('openclaw', (async () => new Response('ok')) as never, () => null)).up).toBe(true)
  })
})

describe('Claude Code as a chat engine', () => {
  it('runs claude -p in the home folder, JSON out, the message after -- (never an option); returns the answer', async () => {
    const run = vi.fn((_c: string, _a: string[], _o: unknown, cb: (e: Error | null, out: string) => void) => cb(null, JSON.stringify({ result: ' All good. ', subtype: 'success' })))
    expect(await askClaudeCode('--dangerously-skip-permissions hi', run as never)).toBe('All good.')
    const [cmd, args, opts] = run.mock.calls[0]!
    expect(cmd).toBe('claude')
    expect(args.slice(0, 5)).toEqual(['-p', '--output-format', 'json', '--max-turns', '8'])
    expect(args[5]).toBe('--allowedTools'); expect(args[6]).toContain('mcp__cosmic-card__get_card'); expect(args[6]).not.toMatch(/delete|execute|purge|use_key|set_|update_|add_|remove_|\*/)
    expect(args.slice(7)).toEqual(['--', '--dangerously-skip-permissions hi'])
    expect(args).not.toContain('--dangerously-skip-permissions')
    expect((opts as { cwd: string }).cwd).not.toMatch(/Cosmic-Browser/)
  })
  it('a stopped turn says why', async () => {
    const run = vi.fn((_c: string, _a: string[], _o: unknown, cb: (e: Error | null, out: string) => void) => cb(null, JSON.stringify({ subtype: 'error_max_turns' })))
    await expect(askClaudeCode('x', run as never)).rejects.toThrow(/error_max_turns/)
  })
})

describe('AGY (Antigravity) as a chat engine', () => {
  it('runs agy --print=<message> in the home folder, JSON out, never skipping permissions; returns the answer', async () => {
    const run = vi.fn((_c: string, _a: string[], _o: unknown, cb: (e: Error | null, out: string) => void) => cb(null, JSON.stringify({ response: ' pong\n', status: 'SUCCESS' })))
    expect(await askAgy('--dangerously-skip-permissions hi', run as never)).toBe('pong')
    const [cmd, args, opts] = run.mock.calls[0]!
    expect(cmd).toBe('agy')
    expect(args).toEqual(['--output-format', 'json', expect.stringMatching(/^--settings=.*mcp\(cosmic-card\/get_card\)/), '--print=--dangerously-skip-permissions hi'])
    expect(args.join(' ')).not.toMatch(/mcp\(\*\)|cosmic-card\/(delete|execute|purge|use_key|set_|update_|add_|remove_)/)
    expect(args).not.toContain('--dangerously-skip-permissions')
    expect((opts as { cwd: string }).cwd).not.toMatch(/Cosmic-Browser/)
  })
  it('a turn whose tool was denied says so instead of "stopped (SUCCESS)"', async () => {
    const run = vi.fn((_c: string, _a: string[], _o: unknown, cb: (e: Error | null, out: string) => void) => cb(null, 'jetski: no output produced\n' + JSON.stringify({ status: 'SUCCESS', response: '', denied_actions: [{ action: 'mcp', display_name: 'McpTool' }] })))
    await expect(askAgy('x', run as never)).rejects.toThrow(/not allowed in chat \(McpTool\)/)
  })
  it('an empty turn says why', async () => {
    const run = vi.fn((_c: string, _a: string[], _o: unknown, cb: (e: Error | null, out: string) => void) => cb(null, JSON.stringify({ status: 'ERROR' })))
    await expect(askAgy('x', run as never)).rejects.toThrow(/ERROR/)
  })
})
