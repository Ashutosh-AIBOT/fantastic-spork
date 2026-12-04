import { mkdtempSync, rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createWebCompanionServer } from '../../src/main/web-companion/server'
import { WebCompanionStore } from '../../src/main/web-companion/store'
import { XomniVoiceStore } from '../../src/main/xomni-voice/store'
import { allEngineTurns } from '../../src/renderer/src/components/agents/engine-chat'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('WebCompanionStore & HTTP Server', () => {
  it('manages allowed cards and custom port cleanly', () => {
    const dir = mkdtempSync(join(tmpdir(), 'wc-store-'))
    temps.push(dir)
    const store = new WebCompanionStore(join(dir, 'cfg.json'), join(dir, 'chats'))
    expect(store.getPort()).toBe(47322)
    expect(store.setPort(48123)).toBe(48123)
    const added = store.toggleCard({ key: 'profile|ashutosh', scope: 'profile', id: 'ashutosh', label: 'Profile Home', cardId: 'profile-home:ashutosh' })
    expect(added.allowed).toBe(true)
    const updated = store.toggleCard({ key: 'profile|ashutosh', scope: 'profile', id: 'ashutosh', label: 'Ashutosh Home', updateOnly: true })
    expect(updated.allowed).toBe(true)
    expect(store.listAllowedCards()[0]?.label).toBe('Ashutosh Home')
    expect(store.isAllowed('profile|ashutosh')).toBe(true)
    const removed = store.toggleCard({ key: 'profile|ashutosh', scope: 'profile', id: 'ashutosh', label: 'Profile Home' })
    expect(removed.allowed).toBe(false)
  })

  it('enforces card allowlist (403 vs 200), creates sessions, and syncs to Electron', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'wc-srv-'))
    temps.push(dir)
    const store = new WebCompanionStore(join(dir, 'cfg.json'), join(dir, 'chats'))
    const voiceStore = new XomniVoiceStore(dir)
    const syncSpy = vi.fn()
    const srv = createWebCompanionServer({
      store,
      voiceStore,
      userData: dir,
      nimProvider: async () => ({ chat: async () => ({ content: 'Hello from Web Companion!' }) }),
      onSyncToElectron: syncSpy
    })
    await new Promise<void>((res) => srv.listen(0, '127.0.0.1', res))
    const port = (srv.address() as AddressInfo).port
    const base = `http://127.0.0.1:${port}`

    try {
      const html = await (await fetch(`${base}/`)).text()
      expect(html).toContain('Allowed Cards')
      expect(html).toContain('+ New chat')

      const denied = await fetch(`${base}/api/chat/send`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: 'profile|ashutosh', text: 'hi' })
      })
      expect(denied.status).toBe(403)

      store.toggleCard({ key: 'profile|ashutosh', scope: 'profile', id: 'ashutosh', label: 'Profile Home' })
      const created = await (await fetch(`${base}/api/chat/new`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: 'profile|ashutosh', mode: 'goals' })
      })).json() as { conv: { id: string; mode: string } }
      expect(created.conv.mode).toBe('goals')

      const sent = await (await fetch(`${base}/api/chat/send`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: 'profile|ashutosh', convId: created.conv.id, mode: 'goals', text: 'Plan my day' })
      })).json() as { conv: { msgs: Array<{ text: string }> }; reply: string }
      expect(sent.reply).toBe('Hello from Web Companion!')
      expect(sent.conv.msgs).toHaveLength(2)
      expect(syncSpy).toHaveBeenCalled()
    } finally {
      await new Promise<void>((res) => srv.close(() => res()))
    }
  })

  it('excludes automated Evening log research and mirror-evening events from card chat history', () => {
    const turns = allEngineTurns([
      { t: 100, level: 'L11', cardId: 'profile-home:ashutosh', kind: 'agent', detail: 'Q: [hermes] Evening log research for L12 card sys-079 on 2026-12-02 | A: ok' },
      { t: 200, level: 'L11', cardId: 'profile-home:ashutosh', kind: 'agent', detail: 'Q: [hermes] What is my goal? | A: Protect family.' }
    ])
    expect(turns).toHaveLength(1)
    expect(turns[0]?.question).toBe('What is my goal?')
  })
})
