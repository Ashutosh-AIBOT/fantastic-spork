import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CardActivityStore } from '../../src/main/card-activity/store'

describe('activity files are cut by the owner\'s local day', () => {
  it('an event just after local midnight is in that local day\'s file (not the previous UTC day)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'act-'))
    const s = new CardActivityStore(dir)
    // cleanEvent() clamps any t more than 7 days from "now", so this must stay relative to today, not a hardcoded date.
    const yesterday = new Date(Date.now() - 86_400_000)
    yesterday.setHours(0, 30, 0, 0)
    const d = new Date(yesterday)
    const expectedFile = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.jsonl`
    s.append([{ t: yesterday.getTime(), kind: 'click', cardId: 'c1', level: 'L12', detail: 'x' } as never])
    const files = readdirSync(join(dir, readdirSync(dir).find((n) => !n.startsWith('.'))!))
    expect(files).toContain(expectedFile)
  })
})
