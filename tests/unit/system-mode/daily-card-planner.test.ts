import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DailyCardPlanner } from '../../../src/main/system-mode/daily-card-planner'
import { MyGoalsStore } from '../../../src/main/people/my-goals-store'

const dirs: string[] = []
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }) })
const mkDir = (): string => { const d = mkdtempSync(join(tmpdir(), 'card-planner-')); dirs.push(d); return d }

describe('DailyCardPlanner', () => {
  it('skips owner cards, plans every non-owner card using its own CARD_TYPES scope and the shared observer summary', async () => {
    const userData = mkDir()
    const askAgent = vi.fn(async (_cardId: string, _level: string, prompt: string) => {
      expect(prompt).toContain('All clear.')
      return 'Yesterday went fine.\n```json\n[{"title":"Fix the bug","minutes":30,"priority":1}]\n```'
    })
    const planner = new DailyCardPlanner({
      userData,
      listCards: () => [
        { cardId: 'earthly-identity', personId: 'vp-person-ashutosh', level: 'L8', isOwnerCard: true },
        { cardId: 'proj-demo', personId: 'vp-person-ashutosh', level: 'L12', isOwnerCard: false }
      ],
      observerSummary: 'All clear.',
      askAgent,
      now: () => new Date('2026-12-06T08:00:00')
    })
    const planned = await planner.runForAllCards()
    expect(planned).toEqual(['proj-demo'])
    expect(askAgent).toHaveBeenCalledTimes(1)

    const store = new MyGoalsStore(join(userData, 'card-goals.json'))
    const doc = await store.get('proj-demo')
    const notes = doc.resultsByDate['2026-12-06']!.notes
    expect(notes.some((n) => n.text.includes('Fix the bug'))).toBe(true)
  })

  it('does not call askAgent again for a card already planned today', async () => {
    const userData = mkDir()
    const askAgent = vi.fn(async () => '```json\n[{"title":"Task","minutes":15,"priority":2}]\n```')
    const deps = { userData, listCards: () => [{ cardId: 'proj-demo', personId: 'p1', level: 'L12' as const, isOwnerCard: false }], observerSummary: 'ok', askAgent, now: () => new Date('2026-12-06T08:00:00') }
    await new DailyCardPlanner(deps).runForAllCards()
    const second = await new DailyCardPlanner({ ...deps, now: () => new Date('2026-12-06T20:00:00') }).runForAllCards()
    expect(second).toEqual([])
    expect(askAgent).toHaveBeenCalledTimes(1)
  })

  it('one card whose agent call throws does not stop the others from being planned, and still gets the templated fallback plan', async () => {
    const userData = mkDir()
    const askAgent = vi.fn(async (cardId: string) => { if (cardId === 'proj-broken') throw new Error('agent down'); return '```json\n[{"title":"OK task","minutes":15,"priority":2}]\n```' })
    const planner = new DailyCardPlanner({
      userData,
      listCards: () => [
        { cardId: 'proj-broken', personId: 'p1', level: 'L12' as const, isOwnerCard: false },
        { cardId: 'proj-fine', personId: 'p1', level: 'L12' as const, isOwnerCard: false }
      ],
      observerSummary: 'ok',
      askAgent,
      now: () => new Date('2026-12-06T08:00:00')
    })
    const planned = await planner.runForAllCards()
    expect(planned.sort()).toEqual(['proj-broken', 'proj-fine'])
    const store = new MyGoalsStore(join(userData, 'card-goals.json'))
    const brokenNotes = (await store.get('proj-broken')).resultsByDate['2026-12-06']!.notes
    expect(brokenNotes.some((n) => n.text.includes('Review morning Earthly Identity scan'))).toBe(true)
  })
})
