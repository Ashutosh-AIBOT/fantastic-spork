// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildSystemData } from '../../../src/main/system/system-tree'

describe('Domains-Lord from the real sources file', () => {
  it('has 13 workspaces that all have cards, with several cards for one domain (one for each section)', () => {
    const { tree } = buildSystemData()
    expect(tree.workspaces).toHaveLength(13)
    for (const w of tree.workspaces) expect(w.cards.length, w.name).toBeGreaterThan(0)
    expect(tree.workspaces[0].cards.filter((c) => c.domain === 1).length).toBeGreaterThan(4)
  })
})
