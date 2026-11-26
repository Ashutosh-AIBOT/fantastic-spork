import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CardActivityStore, readCombined } from '../../../src/main/card-activity'

const seg = (level: string, id: string) => ({ level, id, name: id })
const V1 = [seg('L1', 'L1:the-void'), seg('L2', 'L2:v1')]
const EARTH = [...V1, seg('L3', 'L3:mw'), seg('L4', 'L4:orion'), seg('L5', 'L5:sol'), seg('L6', 'L6:earth')]
const MARS = [...EARTH.slice(0, 5), seg('L6', 'L6:mars')]
const INDIA = [...EARTH, seg('L7', 'L7:india')]
const V2_EARTH = [seg('L1', 'L1:the-void'), seg('L2', 'L2:v2'), seg('L3', 'L3:v2/mw'), seg('L4', 'L4:v2/orion'), seg('L5', 'L5:v2/sol'), seg('L6', 'L6:v2/earth')]

describe('P12: a card reads only its own and its descendants\' logs', () => {
  let root: string
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'scope-'))
    const t = Date.parse('2026-11-27T10:00:00Z')
    new CardActivityStore(root).append([
      { t, cardId: 'L6:earth', level: 'L6', kind: 'click', path: EARTH },
      { t: t + 1, cardId: 'L7:india', level: 'L7', kind: 'click', path: INDIA },
      { t: t + 2, cardId: 'L6:mars', level: 'L6', kind: 'click', path: MARS },
      { t: t + 3, cardId: 'L6:v2/earth', level: 'L6', kind: 'click', path: V2_EARTH },
      { t: t + 4, cardId: 'L7:india', level: 'L7', kind: 'click' }
    ])
  })
  afterEach(() => rmSync(root, { recursive: true, force: true }))

  const ids = (scope: unknown) => readCombined(root, { scope: scope as never, limit: 100 }).map((e) => `${e.cardId}@${e.path?.[1]?.id ?? '-'}`)

  it('Earth (Void 01) sees itself and India; not Mars, not Earth of Void 02', () => {
    // The last India event had no path: the store fills it from India's own path.json (P11), so it is placed correctly.
    expect(ids(EARTH)).toEqual(['L6:earth@L2:v1', 'L7:india@L2:v1', 'L7:india@L2:v1'])
  })
  it('India never sees its parent Earth', () => {
    expect(ids(INDIA)).toEqual(['L7:india@L2:v1', 'L7:india@L2:v1'])
  })
  it('The Void sees every card of every Void; Void 02 sees only its own', () => {
    expect(ids([seg('L1', 'L1:the-void')])).toHaveLength(5)
    expect(ids([seg('L1', 'L1:the-void'), seg('L2', 'L2:v2')])).toEqual(['L6:v2/earth@L2:v2'])
  })
  it('a malformed scope from IPC matches nothing (never everything)', () => {
    expect(ids('L6:earth')).toEqual([])
    expect(ids([{ nope: 1 }])).toEqual([])
  })
  it('no scope = the person\'s own combined view (unchanged behaviour)', () => {
    expect(readCombined(root, { limit: 100 })).toHaveLength(5)
  })
})
