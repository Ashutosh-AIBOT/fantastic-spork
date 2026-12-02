import { describe, expect, it } from 'vitest'
import { toolAllowed } from '../../../src/main/card-control/registry'
import { hierarchyTools } from '../../../src/main/card-control/tools/hierarchy'
import { mcpHierarchySnippets } from '../../../src/main/laptop/mcp-connect'

describe('Whole-Hierarchy Controller MCPs (Observer L7 & Identity L8)', () => {
  it('unlocks full hierarchy tools for L7 observer and L8 identity controllers without widening standard cards', () => {
    const nonPackTool = { cardPack: false }
    const packTool = { cardPack: true }

    // Standard L7 / L8 / L12 without hierarchy flag stay restricted to cardPack tools
    expect(toolAllowed(nonPackTool, { card: { id: 'obs', level: 'L7', path: [] } })).toBe(false)
    expect(toolAllowed(nonPackTool, { card: { id: 'id8', level: 'L8', path: [] } })).toBe(false)
    expect(toolAllowed(nonPackTool, { card: { id: 'proj', level: 'L12', path: [] } })).toBe(false)
    expect(toolAllowed(packTool, { card: { id: 'proj', level: 'L12', path: [] } })).toBe(true)

    // Whole-Hierarchy Controller sessions unlock all tools on their matching level
    expect(toolAllowed(nonPackTool, { card: { id: 'obs', level: 'L7', path: [], hierarchy: 'observer' } })).toBe(true)
    expect(toolAllowed(nonPackTool, { card: { id: 'id8', level: 'L8', path: [], hierarchy: 'identity' } })).toBe(true)

    // Mismatched level + hierarchy flag is rejected
    expect(toolAllowed(nonPackTool, { card: { id: 'proj', level: 'L12', path: [], hierarchy: 'observer' } })).toBe(false)
  })

  it('generates dedicated cosmic-observer-controller and cosmic-identity-controller snippets', () => {
    const obs = mcpHierarchySnippets('obs-world', 'observer', '/app/cosmic-card-mcp.mjs')
    expect(obs.claude).toContain('cosmic-observer-controller')
    expect(obs.claude).toContain('"--hierarchy" "observer"')

    const id = mcpHierarchySnippets('earthly-id', 'identity', '/app/cosmic-card-mcp.mjs')
    expect(id.claude).toContain('cosmic-identity-controller')
    expect(id.claude).toContain('"--hierarchy" "identity"')
  })

  it('exposes hierarchy_overview covering L7..L12 or L8..L12', async () => {
    const overview = hierarchyTools().find((t) => t.name === 'hierarchy_overview')!
    const res = (await overview.run({}, {
      personId: 'ashutosh',
      caller: 'mcp:claude',
      card: { id: 'earthly-id', level: 'L8', path: [], hierarchy: 'identity' }
    })) as { controllerRole: string; levels: Array<{ level: string }> }
    expect(res.controllerRole).toBe('identity')
    expect(res.levels.map((l) => l.level)).toEqual(['L8', 'L9', 'L10', 'L11', 'L12'])
  })
})
