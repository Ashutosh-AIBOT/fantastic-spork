import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseDomainFile, mergeSources, buildRegistry } from '../../../scripts/import-domain-sources.mjs'

const standard = `# Domain 31 — Artificial intelligence

## 🔬 Research, journals and papers

| # | Source | Link | Use it for |
|---|---|---|---|
| 1 | arXiv | https://arxiv.org | Papers |
| 2 | 🇮🇳 NPTEL | https://nptel.ac.in/courses | Courses |

## Automations for this domain

Some prose that is not a table.
`
const trend = `# Domain 0 — Trending

## 🤖 AI

| # | Source | Link | Type | What you get |
|---|---|---|---|---|
| 1 | Hugging Face | https://huggingface.co | 🤖 AI | Models |
`

describe('Domain_Sources parser', () => {
  it('parses both table shapes and ignores prose', () => {
    const rows = parseDomainFile(standard, '031_Artificial_intelligence.md')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      domain: 31, section: '🔬 Research, journals and papers', sectionKind: 'research',
      name: 'arXiv', url: 'https://arxiv.org', use: 'Papers', india: false
    })
    expect(rows[1]).toMatchObject({ name: 'NPTEL', india: true, country: 'IN' })
  })
  it('reads the Domain 0 Type column', () => {
    const rows = parseDomainFile(trend, '000_Domain_0_Trending.md')
    expect(rows[0]).toMatchObject({ domain: 0, sectionKind: 'trend', sourceType: '🤖 AI', name: 'Hugging Face' })
  })
  it('dedupes by normalized host and keeps all rows', () => {
    const merged = mergeSources([
      ...parseDomainFile(standard, '031_Artificial_intelligence.md'),
      ...parseDomainFile(standard, '032_Other.md')
    ])
    expect(merged.sites).toHaveLength(2)
    expect(merged.sourceRows).toBe(4)
    expect(merged.uniqueUrls).toBe(2)
  })
})

it('committed registry has the verified counts', () => {
  const r = JSON.parse(readFileSync(join(process.cwd(), 'src/suites-collection/website-scrapers/shared-website-scraper/websites.json'), 'utf8'))
  expect(r.stats).toEqual({ domainFiles: 101, sourceRows: 15252, uniqueUrls: 13017, hosts: 8369 })
  expect(r.sites.length).toBe(8369 + 14)
})

it('registry timestamps are deterministic', () => {
  const r = JSON.parse(readFileSync(join(process.cwd(), 'src/suites-collection/website-scrapers/shared-website-scraper/websites.json'), 'utf8'))
  expect(r.generatedAt).toBe('2026-11-17T00:00:00.000Z')
  const parsed = parseDomainFile(standard, '031_Artificial_intelligence.md')
  expect(buildRegistry(parsed, []).generatedAt).toBe(buildRegistry(parsed, []).generatedAt)
})
