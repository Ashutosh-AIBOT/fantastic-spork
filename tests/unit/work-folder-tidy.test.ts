import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { desktopReports, exportCollected, exportSummary, moveReports } from '../../src/main/work-folder/tidy'

describe('W-3: Desktop scan reports and exports', () => {
  let desk: string; let root: string
  beforeEach(() => { desk = mkdtempSync(join(tmpdir(), 'desk-')); root = join(desk, 'Cosmic-Work'); mkdirSync(join(desk, 'IDEA')); for (const n of ['scan-report-a-20261126-1247.txt', 'scan-report-a-20261127-0100.txt', 'notes.txt']) writeFileSync(join(desk, n), n) })
  afterEach(() => rmSync(desk, { recursive: true, force: true }))

  it('lists only scan-report-*.txt; moves only those you named; nothing else is touched', () => {
    expect(desktopReports(desk)).toEqual(['scan-report-a-20261126-1247.txt', 'scan-report-a-20261127-0100.txt'])
    expect(moveReports(desk, root, ['scan-report-a-20261126-1247.txt', 'notes.txt', '../etc/passwd'])).toEqual(['scan-report-a-20261126-1247.txt'])
    expect(existsSync(join(root, '60-reports', 'scans', 'scan-report-a-20261126-1247.txt'))).toBe(true)
    expect(readdirSync(desk).sort()).toEqual(['Cosmic-Work', 'IDEA', 'notes.txt', 'scan-report-a-20261127-0100.txt'])
  })

  it('a summary is written as Markdown under 30-summaries/<YYYY>/<MM> with its sources and a tag', () => {
    const f = exportSummary(root, { node: 'card:c1', kind: 'story', period: 'day', start: '2026-11-27', text: 'The rupee fell [1].', builtAt: Date.UTC(2026, 10, 27, 9), by: 'ai', cites: [{ n: 1, title: 'Rupee falls', url: 'https://bbc.ex/1', source: 'bbc' }] }, 'News card')
    expect(f).toBe(join(root, '30-summaries', '2026', '11', 'card_c1-story-day-2026-11-27.md'))
    const md = readFileSync(f, 'utf8')
    expect(md).toMatch(/^# News card — Story \(day 2026-11-27\)/)
    expect(md).toMatch(/1\. \[Rupee falls\]\(https:\/\/bbc\.ex\/1\) · bbc/)
    expect(JSON.parse(readFileSync(`${f}.cosmic-tag.json`, 'utf8')).what).toBe('story summary of News card')
  })

  it('collected items of a month go to 20-collected/<level>/<YYYY-MM>.json', () => {
    const f = exportCollected(root, 'card:c1', '2026-11', [{ id: 1, title: 'x' }])
    expect(JSON.parse(readFileSync(f, 'utf8'))).toEqual([{ id: 1, title: 'x' }])
    expect(f).toBe(join(root, '20-collected', 'card_c1', '2026-11.json'))
  })
})
