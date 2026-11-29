import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DATA_PLACES } from '../../src/shared/data-places'
import { describePlaces } from '../../src/main/data-places'

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : [] })

describe('"Where my data is" (B-17)', () => {
  it('lists every ~/.cosmic folder the app code creates, so nothing is written that the owner cannot see', () => {
    const used = new Set<string>()
    for (const f of walk(join(__dirname, '../../src/main'))) for (const m of readFileSync(f, 'utf8').matchAll(/'\.cosmic', '([a-z-]+)'/g)) used.add(m[1]!)
    expect([...used].filter((x) => !DATA_PLACES.some((p) => p.dir === x))).toEqual([])
    for (const p of DATA_PLACES) { expect(p.dir).toMatch(/^[a-z-]+$/); expect(p.label.length).toBeGreaterThan(3); expect(p.keeps.length).toBeGreaterThan(3) }
    expect(new Set(DATA_PLACES.map((p) => p.dir)).size).toBe(DATA_PLACES.length)
  })
  it('reports the real path, size and file count of each folder, and says when it does not exist yet', () => {
    const home = mkdtempSync(join(tmpdir(), 'places-')); const cosmic = join(home, '.cosmic'); mkdirSync(join(cosmic, 'desk', 'p'), { recursive: true })
    writeFileSync(join(cosmic, 'desk', 'p', 'a.jsonl'), 'x'.repeat(100)); writeFileSync(join(cosmic, 'desk', 'b.json'), 'y'.repeat(50))
    const list = describePlaces(home); const desk = list.find((p) => p.dir === 'desk')!
    expect(desk).toMatchObject({ exists: true, bytes: 150, files: 2, path: join(cosmic, 'desk') }); expect(list.find((p) => p.dir === 'mirror')).toMatchObject({ exists: false, bytes: 0, files: 0 })
    expect(list).toHaveLength(DATA_PLACES.length)
  })
})
