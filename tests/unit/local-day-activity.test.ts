import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CardActivityStore } from '../../src/main/card-activity/store'

describe('activity files are cut by the owner\'s local day', () => {
  it('an event just after local midnight is in that local day\'s file (not the previous UTC day)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'act-'))
    const s = new CardActivityStore(dir)
    const t = new Date(2026, 10, 29, 1, 30, 0).getTime() // 01:30 local on 29 Nov
    s.append([{ t, kind: 'click', cardId: 'c1', level: 'L12', detail: 'x' } as never])
    const files = readdirSync(join(dir, readdirSync(dir).find((n) => !n.startsWith('.'))!))
    expect(files).toContain('2026-11-29.jsonl')
  })
})
