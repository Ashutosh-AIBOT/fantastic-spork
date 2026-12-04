import { describe, expect, it } from 'vitest'
import { findNotes, parseDf, parsePorts, parsePs } from '../../src/main/laptop/health'
import { KNOWN } from '../../src/main/laptop/agents'

describe('laptop health readers', () => {
  it('reads df, ps and ss output', () => {
    expect(parseDf('Filesystem 1K-blocks Used Available Use% Mounted on\n/dev/nvme0n1p2 1000 900 100 90% /\ntmpfs 10 1 9 1% /run\n/dev/nvme0n1p1 100 1 99 1% /boot/efi')).toEqual([{ mount: '/', size: 1024000, used: 921600, pct: 90 }])
    expect(parsePs('  PID %CPU %MEM COMMAND\n 12 55.5 1.2 firefox\n 13 1.0 0.1 bash')[0]).toEqual({ pid: 12, cpu: 55.5, mem: 1.2, name: 'firefox' })
    expect(parsePorts('LISTEN 0 128 127.0.0.1:8100 0.0.0.0:* users:(("surreal",pid=755,fd=36))\nLISTEN 0 4 *:22 *:*')).toEqual([{ port: 8100, process: 'surreal' }])
  })
  it('says what needs attention, and when nothing does', () => {
    const base = { at: 0, host: 'h', uptimeSec: 1, cores: 4, load: [0.1, 0.1, 0.1] as [number, number, number], cpuPct: 5, memTotal: 100, memUsed: 10, swapTotal: 0, swapUsed: 0, disks: [], temps: [], battery: null, gpu: null, top: [], ports: [], failed: [], containers: [], tools: [] }
    expect(findNotes(base)).toEqual([{ level: 'ok', text: 'Nothing needs attention.' }])
    const bad = findNotes({ ...base, disks: [{ mount: '/', used: 95, size: 100, pct: 95 }], memUsed: 95, failed: [{ unit: 'x.service', scope: 'system' }] })
    expect(bad.map((n) => n.level)).toEqual(['bad', 'bad', 'warn'])
  })
  it('only starts agents with a fixed command', () => {
    expect(KNOWN.map((k) => k.id)).toEqual(['hermes', 'openclaw', 'paperclip']); expect(KNOWN.every((k) => k.start)).toBe(true)
    expect(new Set(KNOWN.map((k) => k.id)).size).toBe(KNOWN.length)
  })
})

import { XOMNI_MISSION } from '../../src/main/laptop/mission'
import { buildContext } from '../../src/shared/person-context'
import { ASHUTOSH_ID, defaultsOf } from '../../src/shared/persons'
describe('the mission of Xomni', () => {
  it('carries Ashutosh\'s goal and the duty to continue it', () => {
    expect(XOMNI_MISSION).toMatch(/protect his family and all his loved ones/); expect(XOMNI_MISSION).toMatch(/for eternity/); expect(XOMNI_MISSION).toMatch(/Grow every day/)
    expect(buildContext('Ashutosh', defaultsOf(ASHUTOSH_ID), { values: {}, entries: [] }, 14, ASHUTOSH_ID)).toContain('Goal: Protect my family and all my loved ones')
  })
})

import { layoutItemsFor } from '../../src/shared/base-app-presets'
import { CARD_TYPES } from '../../src/shared/card-types'
import { createHealthServer } from '../../src/main/laptop/health-server'
describe('the Smart AI card', () => {
  it('is a creatable card type whose tabs are Hermes, Paperclip, OpenClaw and System health', () => {
    expect(CARD_TYPES.find((c) => c.id === 'smart_ai')).toMatchObject({ folder: 'smart-ai', ready: true, system: true, label: '🏠 Profile Home' })
    expect(layoutItemsFor('standard', 'smart_ai').map((i) => i.name)).toEqual(['Hermes', 'OpenClaw', 'OpenFang', 'Paperclip', 'VS Code', 'System health'])
    expect(layoutItemsFor('none', 'smart_ai')).toEqual([])
  })
  it('serves the System health page to this laptop only', async () => {
    const srv = createHealthServer()
    await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', resolve))
    try {
      const addr = srv.address() as { port: number }
      const page = await fetch(`http://127.0.0.1:${addr.port}/health`); expect(page.status).toBe(200); expect(await page.text()).toContain('System health')
      const json = await (await fetch(`http://127.0.0.1:${addr.port}/health.json`)).json() as { host: string; notes: unknown[] }; expect(json.host).toBeTruthy(); expect(json.notes.length).toBeGreaterThan(0)
      expect((await fetch(`http://127.0.0.1:${addr.port}/health`, { method: 'DELETE' })).status).toBe(405)
    } finally {
      await new Promise<void>((resolve) => srv.close(() => resolve()))
    }
  })
})

import { isProfileHomeCard, shownInWorkingSpace } from '../../src/shared/profile-home'
describe('the Profile Home card', () => {
  it('is hidden from Working Space lists unless it is the open card', () => {
    const home = { id: 'vp-wei-card-profilehome', cardType: 'smart_ai' }; const other = { id: 'x', cardType: 'freelance' }
    expect(isProfileHomeCard(home)).toBe(true); expect(shownInWorkingSpace(home, null)).toBe(false); expect(shownInWorkingSpace(home, 'other')).toBe(false); expect(shownInWorkingSpace(home, home.id)).toBe(true); expect(shownInWorkingSpace(other, null)).toBe(true)
  })
})

import { isProfileHomeId, profileHomeCardId } from '../../src/shared/profile-home'
describe('Profile Home ids', () => { it('are recognised only for the special card', () => { expect(isProfileHomeId(profileHomeCardId('wei'))).toBe(true); expect(isProfileHomeId('vp-wei-card-content-1')).toBe(false); expect(isProfileHomeId(null)).toBe(false) }) })

import { smartCardContext, smartCardReply } from '../../src/main/laptop'
describe('the chat of a Profile Home card', () => {
  it('answers laptop questions from a live reading and gives the AI the mission and the reading for everything else', async () => {
    expect(await smartCardReply('how is my laptop doing?')).toMatch(/CPU:/); expect(await smartCardReply('write me a poem')).toBeNull()
    const ctx = await smartCardContext(); expect(ctx).toContain('protect his family'); expect(ctx).toContain('Live reading of this laptop')
  })
})
