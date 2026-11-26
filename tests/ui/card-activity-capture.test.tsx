// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startActivityCapture, type CardContext } from '../../src/renderer/src/lib/activity/capture'
import { cardContextOf } from '../../src/renderer/src/lib/activity/card-context'
import type { ActivityEvent } from '../../src/shared/card-activity'

let sent: ActivityEvent[][]
let cap: ReturnType<typeof startActivityCapture>
let ctx: CardContext
beforeEach(() => {
  vi.useFakeTimers()
  sent = []; ctx = { cardId: 'vp-ashutosh-card-profilehome', level: 'L11', label: 'Profile Home' }
  document.body.innerHTML = `
    <button data-testid="run-scan" aria-label="Run mini scan">Run</button>
    <div data-card-id="vp-ashutosh-card-freelance-1" data-card-level="L12"><a id="row">Acme project</a></div>
    <input id="name" name="displayName" value="" />
    <input id="pw" type="password" name="password" />`
  cap = startActivityCapture({ send: (b) => sent.push(b), context: () => ctx, now: () => 1000, dwellMs: 800, flushMs: 2000, maxBatch: 50 })
})
afterEach(() => { cap.stop(); vi.useRealTimers() })
const all = (): ActivityEvent[] => sent.flat()
const el = (sel: string): HTMLElement => document.querySelector(sel)!

describe('activity capture', () => {
  it('records click, double-click and right-click with the control and the current card, batched', () => {
    el('[data-testid="run-scan"]').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 12, clientY: 34 }))
    el('[data-testid="run-scan"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    el('[data-testid="run-scan"]').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))
    expect(sent).toHaveLength(0)
    vi.advanceTimersByTime(2000)
    expect(sent).toHaveLength(1)
    expect(all().map((e) => e.kind)).toEqual(['click', 'dblclick', 'contextmenu'])
    expect(all()[0]).toMatchObject({ cardId: 'vp-ashutosh-card-profilehome', level: 'L11', x: 12, y: 34, target: { testId: 'run-scan', label: 'Run mini scan', text: 'Run', tag: 'button' } })
  })

  it('a data-card-id element wins: a project row click goes to that project card', () => {
    el('#row').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    cap.flush()
    expect(all()[0]).toMatchObject({ cardId: 'vp-ashutosh-card-freelance-1', level: 'L12', target: { text: 'Acme project' } })
  })

  it('records a cursor stop once per element after 0.8 s still', () => {
    const btn = el('[data-testid="run-scan"]')
    btn.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 5, clientY: 6 }))
    vi.advanceTimersByTime(500)
    btn.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 7, clientY: 8 }))
    vi.advanceTimersByTime(800)
    btn.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 7, clientY: 9 }))
    vi.advanceTimersByTime(800)
    el('#row').dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 50, clientY: 60 }))
    vi.advanceTimersByTime(800)
    cap.flush()
    expect(all().map((e) => [e.kind, e.x, e.cardId])).toEqual([['dwell', 7, 'vp-ashutosh-card-profilehome'], ['dwell', 50, 'vp-ashutosh-card-freelance-1']])
  })

  it('never records what is typed: keys in a field are ignored, an edit records only the field', () => {
    const name = el('#name') as HTMLInputElement
    for (const k of ['A', 's', 'h']) name.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))
    name.value = 'Ashutosh secret plan'
    name.dispatchEvent(new Event('change', { bubbles: true }))
    const pw = el('#pw') as HTMLInputElement
    pw.value = 'hunter2'
    pw.dispatchEvent(new Event('change', { bubbles: true }))
    cap.flush()
    expect(all().map((e) => e.kind)).toEqual(['edit', 'edit'])
    expect(all()[0]!.target).toMatchObject({ label: 'displayName', tag: 'input' })
    expect(all()[1]!.target?.label).toBeUndefined()
    const raw = JSON.stringify(all())
    expect(raw).not.toContain('secret plan')
    expect(raw).not.toContain('hunter2')
  })

  it('records shortcut keys (Ctrl+K, Escape) but not plain letters', () => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }))
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    cap.flush()
    expect(all().map((e) => e.key)).toEqual(['Ctrl+K', 'Escape'])
  })

  it('flushes at once when the batch is full, and a failing sender never throws into the app', () => {
    for (let i = 0; i < 50; i++) document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(sent).toHaveLength(1)
    const bad = startActivityCapture({ send: () => { throw new Error('ipc down') }, context: () => ctx, maxBatch: 1 })
    expect(() => document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))).not.toThrow()
    bad.stop()
  })
})

describe('which card is on screen (L1–L12)', () => {
  it.each([
    [{ specialKind: 'cosmos', cosmosLevel: 'void' }, 'L1', 'L1:the-void'],
    [{ specialKind: 'cosmos', cosmosLevel: 'void_instance' }, 'L2', 'L2:v1'],
    [{ specialKind: 'cosmos', cosmosLevel: 'void_instance', voidId: 'v2' }, 'L2', 'L2:v2'],
    [{ specialKind: 'cosmos', cosmosLevel: 'galaxy', path: { galaxy: 'milky-way' } }, 'L3', 'L3:milky-way'],
    [{ specialKind: 'cosmos', cosmosLevel: 'arm', path: { arm: 'orion' } }, 'L4', 'L4:orion'],
    [{ specialKind: 'cosmos', cosmosLevel: 'system', path: { system: 'sol' } }, 'L5', 'L5:sol'],
    [{ specialKind: 'planet', path: { planet: 'earth' } }, 'L6', 'L6:earth'],
    [{ specialKind: 'place', placeId: 'people' }, 'L7', 'L7:people'],
    [{ specialKind: 'identity', personId: 'vp-person-ashutosh' }, 'L8', 'L8:vp-person-ashutosh'],
    [{ specialKind: 'workspace', companyId: 'co-1' }, 'L9', 'L9:co-1'],
    [{ specialKind: 'profile', profileId: 'pr-1' }, 'L10', 'L10:pr-1'],
    [{ specialKind: null, selectedCardId: 'vp-ashutosh-card-profilehome', isProfileHome: true }, 'L11', 'vp-ashutosh-card-profilehome'],
    [{ specialKind: null, selectedCardId: 'vp-ashutosh-card-freelance-1' }, 'L12', 'vp-ashutosh-card-freelance-1'],
    [{ specialKind: null }, 'app', 'app']
  ] as const)('%o → %s', (view, level, cardId) => {
    expect(cardContextOf(view as Parameters<typeof cardContextOf>[0])).toMatchObject({ level, cardId })
  })
})

describe('each Void is its own card (isolation)', () => {
  it('Void 01 and Void 02 never share an activity id, and the path names the right Void', () => {
    const one = cardContextOf({ specialKind: 'cosmos', cosmosLevel: 'void_instance', voidId: 'v1' })
    const two = cardContextOf({ specialKind: 'cosmos', cosmosLevel: 'void_instance', voidId: 'v2' })
    expect(one.cardId).not.toBe(two.cardId)
    expect(two.label).toBe('Void 02')
    const galaxyInTwo = cardContextOf({ specialKind: 'cosmos', cosmosLevel: 'galaxy', voidId: 'v2', path: { galaxy: 'andromeda' } })
    expect(galaxyInTwo.path?.[1]).toEqual({ level: 'L2', id: 'L2:v2', name: 'Void 02' })
  })

  it('the same name under another parent is another card: places per planet, everything per Void', () => {
    const homeEarth = cardContextOf({ specialKind: 'place', placeId: 'home', path: { planet: 'earth' } })
    const homeMars = cardContextOf({ specialKind: 'place', placeId: 'home', path: { planet: 'mars' } })
    expect(homeEarth.cardId).toBe('L7:home')
    expect(homeMars.cardId).toBe('L7:mars/home')
    const mw1 = cardContextOf({ specialKind: 'cosmos', cosmosLevel: 'galaxy', path: { galaxy: 'milky-way' } })
    const mw2 = cardContextOf({ specialKind: 'cosmos', cosmosLevel: 'galaxy', voidId: 'v2', path: { galaxy: 'milky-way' } })
    expect(mw1.cardId).toBe('L3:milky-way')
    expect(mw2.cardId).toBe('L3:v2/milky-way')
  })

  it('a card\'s id is always the last element of its own path', () => {
    for (const view of [
      { specialKind: 'cosmos' as const, cosmosLevel: 'galaxy' as const },
      { specialKind: 'planet' as const },
      { specialKind: 'identity' as const, personId: 'p1' },
      { specialKind: null, selectedCardId: 'c1' }
    ]) {
      const c = cardContextOf(view)
      expect(c.path?.at(-1)?.id).toBe(c.cardId)
    }
  })
})
