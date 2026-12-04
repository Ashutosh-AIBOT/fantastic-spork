import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { CuaCoordinator } from '../../src/main/card-control/cua-coordinator'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
})

function makeCoord(usedPercent = 50): CuaCoordinator {
  const dir = mkdtempSync(join(tmpdir(), 'cua-coord-'))
  temps.push(dir)
  return new CuaCoordinator({
    settingsPath: join(dir, 'settings.json'),
    ramOverride: () => ({ totalGb: 16, usedGb: Math.round((16 * usedPercent) / 10) / 10, freeGb: 8, usedPercent })
  })
}

describe('CuaCoordinator', () => {
  it('runs parallel sessions without conflict and auto-turns OFF on finish', () => {
    const c = makeCoord(40)
    const a = c.requestStart({ cardId: 'l11', cardName: 'Profile Home', level: 'L11', agent: 'Xomni', source: 'sidebar', task: 'Research', resource: 'browser' })
    const b = c.requestStart({ cardId: 'l12', cardName: 'Freelancer', level: 'L12', agent: 'Hermes', source: 'mcp', task: 'Code', resource: 'vscode' })
    expect(a.session.status).toBe('active')
    expect(b.session.status).toBe('active')
    expect(c.getState().sessions).toHaveLength(2)

    c.finishSession('l12')
    expect(c.getState().sessions.map((s) => s.cardId)).toEqual(['l11'])
  })

  it('queues equal/lower-urgency A2A resource requests and promotes on release, or yields on higher urgency', () => {
    const c = makeCoord(40)
    c.requestStart({ cardId: 'a', cardName: 'Card A', level: 'L10', agent: 'Hermes', source: 'mcp', task: 'Browse', resource: 'browser', urgency: 'normal', estimatedTimeSec: 60 })
    const q = c.requestStart({ cardId: 'b', cardName: 'Card B', level: 'L9', agent: 'OpenClaw', source: 'mcp', task: 'Check site', resource: 'browser', urgency: 'normal', estimatedTimeSec: 30 })
    expect(q.session.status).toBe('queued')
    expect(q.a2a?.outcome).toBe('queued')

    const fin = c.finishSession('a')
    expect(fin.promoted?.cardId).toBe('b')
    expect(c.getState().sessions[0].status).toBe('active')

    const hi = c.requestStart({ cardId: 'c', cardName: 'Profile Home', level: 'L11', agent: 'Xomni', source: 'sidebar', task: 'Urgent', resource: 'browser', urgency: 'critical', estimatedTimeSec: 15 })
    expect(hi.session.status).toBe('active')
    expect(hi.a2a?.outcome).toBe('yielded')
    expect(c.getState().sessions.map((s) => s.cardId)).toEqual(['c'])
  })

  it('auto-kills lowest priority non-protected task when RAM Guard is ON and above limit, and skips when OFF', () => {
    let pct = 50
    const dir = mkdtempSync(join(tmpdir(), 'cua-ram-'))
    temps.push(dir)
    const c = new CuaCoordinator({ settingsPath: join(dir, 's.json'), ramOverride: () => ({ totalGb: 16, usedGb: 14, freeGb: 2, usedPercent: pct }) })
    c.updateSettings({ ramLimitPercent: 80, autoKillEnabled: true })

    c.requestStart({ cardId: 'home', cardName: 'Profile Home', level: 'L11', agent: 'Xomni', source: 'sidebar', task: 'Important', urgency: 'low' })
    c.requestStart({ cardId: 'leaf', cardName: 'Leaf', level: 'L12', agent: 'Hermes', source: 'mcp', task: 'Low job', urgency: 'low' })

    pct = 85
    const next = c.requestStart({ cardId: 'mid', cardName: 'Mid', level: 'L8', agent: 'OpenClaw', source: 'mcp', task: 'New task', urgency: 'normal' })
    expect(next.killedForRam?.cardId).toBe('leaf')
    expect(c.getState().sessions.map((s) => s.cardId)).toEqual(['home', 'mid'])

    c.updateSettings({ autoKillEnabled: false })
    const noKill = c.requestStart({ cardId: 'another', cardName: 'Another', level: 'L9', agent: 'Hermes', source: 'mcp', task: 'Keep all' })
    expect(noKill.killedForRam).toBeNull()
  })
})
