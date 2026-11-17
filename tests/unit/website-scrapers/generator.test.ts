import { describe, expect, it } from 'vitest'
import { renderSiteDoor, validateCustomFolders } from '../../../scripts/gen-website-scrapers.mjs'

describe('scraper generator', () => {
  it('emits only custom adapters of the requested kind', () => {
    const out = renderSiteDoor([
      { id: 'arxiv-org', kind: 'source', status: 'custom' },
      { id: 'remoteok', kind: 'job', status: 'custom' },
      { id: 'nasa-gov', kind: 'source', status: 'done' }
    ], 'source')
    expect(out).toContain("'arxiv-org'")
    expect(out).not.toContain('remoteok')
    expect(out).not.toContain('nasa-gov')
  })
  it('rejects a custom site with no folder', () => {
    expect(() => validateCustomFolders([{ id: 'ghost', kind: 'source', status: 'custom' }], new Set()))
      .toThrow(/ghost.*folder/i)
  })
})
