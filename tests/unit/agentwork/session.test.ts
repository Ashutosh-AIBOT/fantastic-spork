import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  fromPartition: vi.fn(),
  windows: [] as Array<{ opts: Record<string, unknown>; url?: string; handlers: Record<string, (...a: never[]) => unknown>; focus: () => void; isDestroyed: () => boolean }>,
  tweaks: vi.fn()
}))

vi.mock('electron', () => ({
  session: { fromPartition: h.fromPartition },
  BrowserWindow: class {
    private rec: (typeof h.windows)[number]
    webContents = { setWindowOpenHandler: (fn: never) => { this.rec.handlers.open = fn } }
    constructor(opts: Record<string, unknown>) {
      this.rec = { opts, handlers: {}, focus: vi.fn(), isDestroyed: () => false }
      h.windows.push(this.rec)
    }
    on(ev: string, fn: never): void { this.rec.handlers[ev] = fn }
    focus(): void { this.rec.focus() }
    isDestroyed(): boolean { return false }
    async loadURL(u: string): Promise<void> { this.rec.url = u }
  }
}))
vi.mock('../../../src/main/profiles/session-partition', () => ({ applyChromeSessionTweaks: h.tweaks }))

import { fetchForCard, openSignInWindow, partitionForAgentWork } from '../../../src/suites-collection/full-control/agentwork/main/session'

beforeEach(() => {
  h.windows.length = 0
  h.fromPartition.mockReset().mockReturnValue({ fetch: vi.fn().mockResolvedValue(new Response('{}')) })
  h.tweaks.mockClear()
})

describe('agentwork session', () => {
  it('uses one isolated partition per card, with the original suite\'s name format', () => {
    expect(partitionForAgentWork('p1')).toBe('persist:card-p1-agentwork')
    expect(partitionForAgentWork('p2')).not.toBe(partitionForAgentWork('p1'))
  })

  it('with a profile it shares the AgentWork TAB login: persist:profile-<profile>-link-agentwork', async () => {
    expect(partitionForAgentWork('p1', 'prof-9')).toBe('persist:profile-prof-9-link-agentwork')
    await fetchForCard('card-A', 'prof-9')('https://x.example.com', {})
    expect(h.fromPartition).toHaveBeenCalledWith('persist:profile-prof-9-link-agentwork')
    await openSignInWindow('card-A', 'https://agents.excellencetechnologies.in', 'prof-9')
    expect((h.windows[0].opts.webPreferences as { partition: string }).partition).toBe('persist:profile-prof-9-link-agentwork')
  })

  it('cards of the same profile share one sign-in window; different profiles get their own', async () => {
    await openSignInWindow('c1', 'https://agents.excellencetechnologies.in', 'prof-1')
    await openSignInWindow('c2', 'https://agents.excellencetechnologies.in', 'prof-1')
    await openSignInWindow('c3', 'https://agents.excellencetechnologies.in', 'prof-2')
    expect(h.windows).toHaveLength(2)
  })

  it('fetches through the card\'s own session only', async () => {
    await fetchForCard('card-A')('https://x.example.com', {})
    expect(h.fromPartition).toHaveBeenCalledWith('persist:card-card-A-agentwork')
    expect(h.tweaks).toHaveBeenCalledWith('persist:card-card-A-agentwork')
  })

  it('opens the sign-in window sandboxed, on the card partition, without node access or preload', async () => {
    await openSignInWindow('card-A', 'https://agents.excellencetechnologies.in')
    const w = h.windows[0]
    expect(w.url).toBe('https://agents.excellencetechnologies.in')
    expect(w.opts.webPreferences).toEqual({ partition: 'persist:card-card-A-agentwork', sandbox: true, contextIsolation: true, nodeIntegration: false })
  })

  it('reuses (focuses) an already open window for the same card', async () => {
    await openSignInWindow('card-B', 'https://agents.excellencetechnologies.in')
    await openSignInWindow('card-B', 'https://agents.excellencetechnologies.in')
    expect(h.windows).toHaveLength(1)
    expect(h.windows[0].focus).toHaveBeenCalled()
  })

  it('never lets the sign-in page open another window; only https links are followed in place', async () => {
    await openSignInWindow('card-C', 'https://agents.excellencetechnologies.in')
    const open = h.windows[0].handlers.open as unknown as (d: { url: string }) => { action: string }
    expect(open({ url: 'https://accounts.google.com/x' })).toEqual({ action: 'deny' })
    expect(h.windows[0].url).toBe('https://accounts.google.com/x')
    expect(open({ url: 'file:///etc/passwd' })).toEqual({ action: 'deny' })
    expect(h.windows[0].url).toBe('https://accounts.google.com/x')
  })
})
