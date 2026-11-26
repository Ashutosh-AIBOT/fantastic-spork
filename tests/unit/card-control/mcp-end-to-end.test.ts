import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { readFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { buildCardControl } from '../../../src/main/card-control/build'
import type { CardControl } from '../../../src/main/card-control/registry'
import { handleCardControlHttp } from '../../../src/main/card-control/http'
import { fakeDeps } from './fakes'

const TOKEN = 'test-token-0123456789abcdef'
const SCRIPT = join(__dirname, '../../../scripts/cosmic-card-mcp.mjs')

/** Talks JSON-RPC to the real MCP script, which forwards to the real health-server handler. */
class McpClient {
  private buf = ''
  private waiting = new Map<number, (v: Record<string, unknown>) => void>()
  private next = 1
  constructor(private readonly p: ChildProcessWithoutNullStreams) {
    p.stdout.on('data', (c: Buffer) => {
      this.buf += c.toString()
      let i: number
      while ((i = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, i); this.buf = this.buf.slice(i + 1)
        const msg = JSON.parse(line) as { id: number }
        this.waiting.get(msg.id)?.(msg as unknown as Record<string, unknown>); this.waiting.delete(msg.id)
      }
    })
  }
  rpc(method: string, params?: unknown): Promise<Record<string, unknown>> {
    const id = this.next++
    return new Promise((resolve) => { this.waiting.set(id, resolve); this.p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n') })
  }
  async tool(name: string, args: Record<string, unknown> = {}): Promise<{ text: string; isError: boolean }> {
    const r = (await this.rpc('tools/call', { name, arguments: args })).result as { content: Array<{ text: string }>; isError?: boolean }
    return { text: r.content[0].text, isError: r.isError === true }
  }
}

const startScript = (port: number, token: string, person = 'vp-person-ashutosh'): ChildProcessWithoutNullStreams =>
  spawn(process.execPath, [SCRIPT, person, '--agent', 'hermes'], { env: { ...process.env, COSMIC_MCP_PORT: String(port), COSMIC_MCP_TOKEN: token } })

describe('MCP end to end: script → health server → card control', () => {
  let server: Server
  let port = 0
  let control: CardControl
  let f: ReturnType<typeof fakeDeps>
  let proc: ChildProcessWithoutNullStreams
  let mcp: McpClient
  const audits: string[] = []

  beforeAll(async () => {
    vi.stubEnv('COSMIC_MCP_TOKEN', TOKEN)
    vi.resetModules()
    const { createHealthServer } = await import('../../../src/main/laptop/health-server')
    f = fakeDeps()
    control = buildCardControl(f.deps, (e) => audits.push(`${e.caller} ${e.tool} ${e.status}`))
    server = createHealthServer((req, res, path, person) => handleCardControlHttp(control, req, res, path, person))
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    port = (server.address() as AddressInfo).port
    proc = startScript(port, TOKEN)
    mcp = new McpClient(proc)
  })
  afterAll(async () => { proc?.kill(); await new Promise((r) => server.close(r)); vi.unstubAllEnvs() })

  it('initializes with the protocol version the client asks for, and answers ping', async () => {
    const init = (await mcp.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } })).result as Record<string, unknown>
    expect(init).toMatchObject({ protocolVersion: '2025-06-18', serverInfo: { name: 'cosmic-card' }, capabilities: { tools: {} } })
    expect((await mcp.rpc('initialize', { protocolVersion: '1999-01-01' })).result).toMatchObject({ protocolVersion: '2025-11-25' })
    expect((await mcp.rpc('ping')).result).toEqual({})
    expect((await mcp.rpc('nope/unknown')).error).toMatchObject({ code: -32601 })
  })

  it('lists the tools served by the app', async () => {
    const tools = ((await mcp.rpc('tools/list')).result as { tools: Array<{ name: string }> }).tools
    expect(tools.map((t) => t.name)).toEqual(control.list().map((t) => t.name))
  })

  it('reads and writes the card through MCP, audited under the agent name', async () => {
    expect((await mcp.tool('log_card_checkin', { note: 'via mcp' })).isError).toBe(false)
    expect(f.data['vp-person-ashutosh'].entries[0].data).toEqual({ note: 'via mcp' })
    const projects = JSON.parse((await mcp.tool('list_profile_projects')).text) as Array<{ id: string }>
    expect(projects.map((p) => p.id)).toContain('vp-ashutosh-card-freelance-1')
    expect(audits).toContain('mcp:hermes log_card_checkin done')
  })

  it('returns tool errors as MCP errors', async () => {
    expect(await mcp.tool('update_profile_stage', { stage: 9 })).toMatchObject({ isError: true })
    expect(await mcp.tool('no_such_tool')).toEqual({ isError: true, text: 'Error: unknown tool: no_such_tool' })
  })

  it('queues a delete, which only the card UI can approve', async () => {
    const out = await mcp.tool('delete_profile_project', { projectId: 'legacy-card' })
    expect(out.text).toMatch(/^WAITING FOR APPROVAL \(approvalId [\w-]+\)/)
    expect(f.deps.projects.remove).not.toHaveBeenCalled()
    const id = /approvalId ([\w-]+)/.exec(out.text)?.[1] ?? ''
    for (const path of ['/api/mcp/decide', '/api/mcp/approve', `/api/mcp/approvals/${id}`]) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`, { method: 'POST', headers: { 'x-mcp-token': TOKEN }, body: JSON.stringify({ approvalId: id, approved: true }) })
      expect(res.status).toBe(404)
    }
    expect(await mcp.tool('approve_action', { approvalId: id })).toMatchObject({ isError: true })
    expect(f.deps.projects.remove).not.toHaveBeenCalled()
    await control.decide(id, true)
    expect(f.deps.projects.remove).toHaveBeenCalledWith('legacy-card')
  })

  it('refuses callers without the right token, and oversized bodies', async () => {
    expect((await fetch(`http://127.0.0.1:${port}/api/mcp/tools`)).status).toBe(401)
    expect((await fetch(`http://127.0.0.1:${port}/api/mcp/tools`, { headers: { 'x-mcp-token': 'wrong-token-0123456789ab' } })).status).toBe(401)
    const big = await fetch(`http://127.0.0.1:${port}/api/mcp/call`, { method: 'POST', headers: { 'x-mcp-token': TOKEN }, body: JSON.stringify({ name: 'log_card_checkin', arguments: { note: 'x'.repeat(1_100_000) } }) }).catch(() => null)
    expect(big === null || big.status === 400).toBe(true)
    const bad = startScript(port, 'wrong-token-0123456789ab')
    const client = new McpClient(bad)
    const r = await client.tool('get_project_card')
    bad.kill()
    expect(r.isError).toBe(true)
    expect(r.text).toContain('401')
  })

  it('says clearly when the app is not running', async () => {
    const lonely = startScript(1, TOKEN)
    const r = await new McpClient(lonely).tool('get_laptop_health')
    lonely.kill()
    expect(r).toMatchObject({ isError: true })
    expect(r.text).toMatch(/not running|ECONNREFUSED|EACCES/)
  })

  it('has no approve route anywhere in the HTTP layer', () => {
    const http = readFileSync(join(__dirname, '../../../src/main/card-control/http.ts'), 'utf8')
    expect(http).not.toMatch(/\.decide\(/)
  })
})
