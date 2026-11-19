import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { missingRows } from '../../scripts/verify-domain-sources.mjs'

const md = (rows: string[]): string => `# Domain 3 — Physics\n\n## 🏛️ Official bodies and primary sources\n\n| # | Name | URL | What it gives |\n|---|---|---|---|\n${rows.join('\n')}\n`

describe('verify-domain-sources', () => {
  it('finds every row of an md file on disk and names a row that is missing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsv-'))
    writeFileSync(join(dir, '003_Physics.md'), md(['| 1 | Not On Disk | https://not-on-disk.example/a | something |']))
    const base = mkdtempSync(join(tmpdir(), 'dsb-')); mkdirSync(join(base, '01-g', '003-physics'), { recursive: true })
    writeFileSync(join(base, '01-g', '003-physics', 'websites.json'), '[]')
    const r = missingRows(dir, base)
    expect(r.rows).toBe(1); expect(r.missing).toHaveLength(1); expect(r.missing[0]).toMatchObject({ name: 'Not On Disk', file: '003_Physics.md' })
    writeFileSync(join(base, '01-g', '003-physics', 'websites.json'), JSON.stringify([{ id: 'x', links: [{ url: 'https://not-on-disk.example/a', name: 'Not On Disk', section: '🏛️ Official bodies and primary sources' }] }]))
    expect(missingRows(dir, base).missing).toHaveLength(0)
  })
})
