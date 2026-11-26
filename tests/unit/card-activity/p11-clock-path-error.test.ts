import { describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { computeMedian, checkNetworkClockSkew, ActivityClock } from '../../../src/main/card-activity/clock'
import { formatActivityTime, collapseEarthPath } from '../../../src/shared/activity-time'
import { CardActivityStore } from '../../../src/main/card-activity/store'
import { exportCombined } from '../../../src/main/card-activity/query'
import { buildCardHierarchyPath, cardContextOf } from '../../../src/renderer/src/lib/activity/card-context'
import { startActivityCapture } from '../../../src/renderer/src/lib/activity/capture'
import { runTimedIpc } from '../../../src/main/ipc/handle'

describe('P11 activity clock, hierarchy path, and error logging', () => {
  it('computes median clock skew and falls back to null when offline', async () => {
    expect(computeMedian([100, 500, 300])).toBe(300)
    expect(computeMedian([100, 200, 300, 400])).toBe(250)

    const sampleSkew = await checkNetworkClockSkew(
      async (url) => {
        if (url.includes('google')) return { ok: true, dateHeader: new Date(1_700_000_005_000).toUTCString() }
        throw new Error('offline')
      },
      undefined,
      () => 1_700_000_000_000
    )
    expect(sampleSkew.skewMs).toBe(5000)

    const offlineSkew = await checkNetworkClockSkew(async () => { throw new Error('offline') })
    expect(offlineSkew.skewMs).toBeNull()

    const clock = new ActivityClock(async () => ({ skewMs: null, checkedAt: 1, sources: [] }))
    await clock.refresh()
    expect(clock.current().skewMs).toBeNull()
  })

  it('formats skewed time and unverified badge', () => {
    const t = Date.UTC(2026, 10, 26, 10, 0, 0, 123)
    const skewed = formatActivityTime(t, 5000, 'Asia/Kolkata', 330)
    expect(skewed.timeText).toContain('15:30:05.123')
    expect(skewed.skewBadge).toContain('clock off by 5.0 s')
    expect(skewed.unverified).toBe(false)

    const unverified = formatActivityTime(t, null, 'UTC', 0)
    expect(unverified.unverified).toBe(true)
    expect(unverified.skewBadge).toBe('time not verified')
  })

  it('builds L1–L12 paths for earth and void-plans and collapses Earth prefix', () => {
    const earthL12 = cardContextOf({
      specialKind: null,
      selectedCardId: 'proj-1',
      placeId: 'office',
      personId: 'ashutosh',
      companyId: 'orbit',
      profileId: 'prof-1',
      mode: 'earth'
    })
    expect(earthL12.level).toBe('L12')
    expect(earthL12.path?.map((s) => s.level)).toEqual(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L12'])
    expect(earthL12.path?.[5]?.id).toBe('L6:earth')

    const collapsed = collapseEarthPath(earthL12.path ?? [])
    expect(collapsed.collapsedPrefix.map((s) => s.level)).toEqual(['L1', 'L2', 'L3', 'L4', 'L5'])
    expect(collapsed.visible[0]?.level).toBe('L6')

    const voidL6 = buildCardHierarchyPath({
      specialKind: 'planet',
      path: { galaxy: 'g1', arm: 'a1', system: 's1', planet: 'mars' },
      mode: 'void-plans'
    })
    expect(voidL6?.map((s) => s.level)).toEqual(['L1', 'L2', 'L3', 'L4', 'L5', 'L6'])
    expect(voidL6?.[5]?.id).toBe('L6:mars')
  })

  it('persists path.json, fills missing path on read, and masks tokens/home dir in errors', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p11-act-'))
    const store = new CardActivityStore(dir, { skewMs: () => 2500 })
    const p = [
      { level: 'L1' as const, id: 'L1:the-void', name: 'The Void' },
      { level: 'L12' as const, id: 'proj-9', name: 'Secret Proj' }
    ]
    store.append([
      {
        t: Date.UTC(2026, 10, 26, 12, 0, 0),
        kind: 'error',
        cardId: 'proj-9',
        level: 'L12',
        path: p,
        source: { layer: 'main', method: 'ipc.test' },
        outcome: 'error',
        durationMs: 42,
        error: {
          name: 'Error',
          message: 'Token ghp_abc1234567890 failed',
          stack: 'Error: boom\n  at /home/ashutosh/app/src/index.ts:10:2\n  at hf_AbCdEfGhIjKlMnOpQrStUvWxYz0123456789'
        }
      },
      {
        t: Date.UTC(2026, 10, 26, 12, 0, 1),
        kind: 'click',
        cardId: 'proj-9',
        level: 'L12'
      }
    ])

    const rows = store.read({ cardId: 'proj-9' })
    expect(rows).toHaveLength(2)
    expect(rows[0].skewMs).toBe(2500)
    expect(rows[0].error?.message).not.toContain('ghp_')
    expect(rows[0].error?.stack).toContain('~')
    expect(rows[0].error?.stack).not.toContain('/home/ashutosh')
    expect(rows[0].error?.stack).not.toContain('hf_AbCdEfGhIjKlMnOpQrStUvWxYz0123456789')
    // Second event without path gets backfilled from path.json
    expect(rows[1].path).toEqual(p)

    const csv = exportCombined(dir, { cardIds: ['proj-9'] }, 'csv')
    expect(csv.split('\n')[0]).toBe('time_local,time_utc,skew_ms,path,level,card,kind,method,outcome,duration_ms,error,detail')
    fs.rmSync(dir, { recursive: true, force: true })
  })

  it('captures window errors with masked secrets and runTimedIpc logs failed IPC calls', async () => {
    const sent: Array<{ kind: string; error?: { message: string }; source?: { method: string } }> = []
    const listeners = new Map<string, Array<(e: Event) => void>>()
    const fakeWin = {
      addEventListener: (name: string, fn: (e: Event) => void) => {
        const list = listeners.get(name) ?? []
        list.push(fn)
        listeners.set(name, list)
      },
      removeEventListener: vi.fn()
    } as unknown as Window

    const fakeDoc = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    } as unknown as Document

    const cap = startActivityCapture({
      send: (batch) => sent.push(...batch),
      context: () => ({ cardId: 'proj-1', level: 'L12', label: 'Proj 1' }),
      root: fakeDoc,
      win: fakeWin
    })

    const errEvt = new Event('error') as ErrorEvent & { message: string; error: Error }
    Object.defineProperty(errEvt, 'message', { value: 'Failed with nvapi-secret123456' })
    Object.defineProperty(errEvt, 'error', { value: new Error('Failed with nvapi-secret123456') })
    listeners.get('error')?.forEach((fn) => fn(errEvt))
    cap.flush()
    cap.stop()

    expect(sent.some((e) => e.kind === 'error' && e.source?.method === 'window.onerror' && !e.error?.message.includes('nvapi-secret123456'))).toBe(true)

    const appended: unknown[] = []
    await expect(
      runTimedIpc('test:fail', { cardId: 'proj-1' }, async () => { throw new Error('boom') }, (evt) => appended.push(evt))
    ).rejects.toThrow('boom')
    expect(appended).toHaveLength(1)
  })
})
