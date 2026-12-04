import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { resolveRolePolicy, isToolAllowedByRole } from '../../src/shared/card-roles'
import { createCardControl, toolAllowed } from '../../src/main/card-control/registry'
import { resolveAppCardWithProjects } from '../../src/main/card-control/wire'
import { memoryTools } from '../../src/main/card-control/tools/memory'
import type { CardControlDeps } from '../../src/main/card-control/deps'
import { createMemPalaceClient } from '../../src/main/mempalace-bridge/client'
import { assertWingAccess, deriveRoom, deriveWing } from '../../src/main/mempalace-bridge/wings'
import { KnowledgeStore } from '../../src/main/knowledge/store'
import { resolveNodeScope, saveResearchObservation, sharedWorldSources } from '../../src/main/collections/agent-wire'

const dirs: string[] = []
function tempDir(): string {
  const d = mkdtempSync(join(tmpdir(), 'cosmic-phase1-'))
  dirs.push(d)
  return d
}

afterEach(() => {
  while (dirs.length) {
    rmSync(dirs.pop()!, { recursive: true, force: true })
  }
})

describe('Phase 1: Role isolation (PM vs DM vs President)', () => {
  it('grants full world & sibling access to President / L1 / L7 observer / L8 identity / L11', () => {
    for (const card of [
      undefined,
      { id: 'L1:the-void', level: 'L1' as const },
      { id: 'obs-1', level: 'L7' as const, hierarchy: 'observer' as const },
      { id: 'id-1', level: 'L8' as const, hierarchy: 'identity' as const },
      { id: 'home-1', level: 'L11' as const }
    ]) {
      const p = resolveRolePolicy(card)
      expect(p.workDomain).toBe('president')
      expect(p.canReadWorld).toBe(true)
      expect(p.canReadSiblingCards).toBe(true)
      expect(p.deniedTools).toEqual([])
    }
  })

  it('isolates PM and DM L12 cards from sibling cards and blocks denied tools in toolAllowed', () => {
    const pmCard = { id: 'pm-1', level: 'L12' as const, path: [], cardType: 'saas_startup' }
    const dmCard = { id: 'dm-1', level: 'L12' as const, path: [], cardType: 'social_media' }

    const pmPolicy = resolveRolePolicy(pmCard)
    expect(pmPolicy.workDomain).toBe('pm')
    expect(pmPolicy.canReadWorld).toBe(true)
    expect(pmPolicy.canReadSiblingCards).toBe(false)

    const dmPolicy = resolveRolePolicy(dmCard)
    expect(dmPolicy.workDomain).toBe('dm')
    expect(dmPolicy.canReadWorld).toBe(true)
    expect(dmPolicy.canReadSiblingCards).toBe(false)

    expect(toolAllowed({ name: 'clean_laptop_cache', cardPack: true }, { card: pmCard })).toBe(false)
    expect(toolAllowed({ name: 'vault_backup', cardPack: true }, { card: pmCard })).toBe(false)
    expect(toolAllowed({ name: 'execute_cleanup', cardPack: true }, { card: pmCard })).toBe(false)
    expect(toolAllowed({ name: 'hierarchy_run_all_schedules', cardPack: true }, { card: pmCard })).toBe(false)
    expect(toolAllowed({ name: 'ask_card_agent', cardPack: true }, { card: pmCard })).toBe(true)
    expect(toolAllowed({ name: 'ask_card_agent', cardPack: true }, { card: dmCard })).toBe(false)
    expect(toolAllowed({ name: 'run_card_agent_task', cardPack: true }, { card: dmCard })).toBe(false)
    expect(toolAllowed({ name: 'system_mode_run_queue', cardPack: true }, { card: dmCard })).toBe(false)
    expect(toolAllowed({ name: 'memory_recall', cardPack: true }, { card: pmCard })).toBe(true)
    expect(toolAllowed({ name: 'memory_remember', cardPack: true }, { card: dmCard })).toBe(true)
    expect(isToolAllowedByRole('get_card', pmPolicy)).toBe(true)
  })

  it('resolveAppCardWithProjects returns null for missing cards, resolves L12 projects, and preserves L1:the-void', async () => {
    expect(await resolveAppCardWithProjects('L1:the-void', async () => [])).toMatchObject({ id: 'L1:the-void', level: 'L1' })
    expect(await resolveAppCardWithProjects('missing-card', async () => [])).toBeNull()
    expect(await resolveAppCardWithProjects('unseen-card', async () => [{ id: 'unseen-card', cardType: 'saas_startup' }])).toMatchObject({ id: 'unseen-card', level: 'L12', cardType: 'saas_startup' })
  })
})

describe('Phase 1: Scoped knowledge (private card + shared world-*, never siblings)', () => {
  it('allows L12 cards with canReadWorld to read own sites + world-*/wl-*/research:public, never sibling private sites', async () => {
    const dir = tempDir()
    const store = new KnowledgeStore(join(dir, 'catalog.db'))
    try {
      const nowIso = new Date().toISOString()
      store.ingest('world-ai', [{
        title: 'World AI Update', url: 'https://example.com/world-ai', publishedAt: nowIso,
        snippet: 'Shared world AI news', sourceId: 'world-ai', siteId: 'world-ai', hash: 'h1', fetchedAt: nowIso
      }])
      store.ingest('wl-tech', [{
        title: 'Watchlist Tech', url: 'https://example.com/wl-tech', publishedAt: nowIso,
        snippet: 'Shared watchlist item', sourceId: 'wl-tech', siteId: 'wl-tech', hash: 'h2', fetchedAt: nowIso
      }])
      store.ingest('sibling-private-site', [{
        title: 'Sibling Secret', url: 'https://example.com/secret', publishedAt: nowIso,
        snippet: 'Sibling private data', sourceId: 'sibling-private-site', siteId: 'sibling-private-site', hash: 'h3', fetchedAt: nowIso
      }])

      const world = sharedWorldSources(store.db)
      expect(world).toContain('world-ai')
      expect(world).toContain('wl-tech')
      expect(world).toContain('research:public')
      expect(world).not.toContain('sibling-private-site')

      const scope = await resolveNodeScope(
        { scope: 'card', id: 'card-pm-1' },
        {
          db: store.db,
          websites: (id) => (id === 'card-pm-1' ? ['pm-private-site'] : ['sibling-private-site']),
          listCards: async () => [
            { id: 'card-pm-1', cardType: 'saas_startup' },
            { id: 'card-dm-2', cardType: 'social_media' }
          ]
        }
      )

      expect(scope).not.toBeNull()
      expect(scope).toContain('pm-private-site')
      expect(scope).toContain('card:card-pm-1')
      expect(scope).toContain('world-ai')
      expect(scope).toContain('wl-tech')
      expect(scope).toContain('research:public')
      expect(scope).not.toContain('sibling-private-site')
      expect(scope).not.toContain('card:card-dm-2')

      const voidScope = await resolveNodeScope(
        { scope: 'void', id: 'the-void' },
        { db: store.db, listCards: async () => [] }
      )
      expect(voidScope).toBeNull()

      // saveResearchObservation must persist even when o.url is undefined, tagging card:<id> vs world:research.
      saveResearchObservation(store, { id: 'obs-card-1', kind: 'answer', text: 'Card specific finding', fetchedAt: Date.now() }, 'pricing strategy', { scope: 'card', id: 'card-pm-1' })
      saveResearchObservation(store, { id: 'obs-world-1', kind: 'answer', text: 'Global market trend', url: 'https://example.com/trend', fetchedAt: Date.now() }, 'ai market', { scope: 'planet', id: 'earth' })

      const savedRows = store.db.prepare('SELECT source_id, tag, canonical_url FROM items WHERE source_id IN (?, ?) ORDER BY source_id').all('card:card-pm-1', 'research:public') as Array<{ source_id: string; tag: string; canonical_url: string }>
      expect(savedRows).toEqual([
        { source_id: 'card:card-pm-1', tag: 'card:card-pm-1', canonical_url: 'https://research.cosmic.local/answer/obs-card-1' },
        { source_id: 'research:public', tag: 'world:research', canonical_url: 'https://example.com/trend' }
      ])
    } finally {
      store.close()
    }
  })
})

describe('Phase 1: MemPalace wing isolation & card-control memory tools', () => {
  it('derives wing strictly from ToolContext and rejects cross-wing assertions', () => {
    expect(deriveWing({ personId: 'ashutosh', card: { id: 'card-1', level: 'L12', path: [] } })).toBe('ashutosh:card-1')
    expect(deriveWing({ personId: 'ashutosh' })).toBe('ashutosh:home')
    expect(deriveRoom('  Decisions / Q1  ')).toBe('Decisions-Q1')
    expect(() => assertWingAccess('ashutosh:card-2', { personId: 'ashutosh', card: { id: 'card-1', level: 'L12', path: [] } }))
      .toThrow(/mempalace_scope_violation/)
  })

  it('isolates memory_remember and memory_recall per personId:cardId wing', async () => {
    const dir = tempDir()
    const memory = createMemPalaceClient({ userData: dir })
    const tools = memoryTools({ memory } as unknown as CardControlDeps)
    const control = createCardControl(tools, () => {})

    const ctxCardA = { personId: 'ashutosh', caller: 'mcp:hermes', card: { id: 'card-a', level: 'L12' as const, path: [] } }
    const ctxCardB = { personId: 'ashutosh', caller: 'mcp:hermes', card: { id: 'card-b', level: 'L12' as const, path: [] } }
    const ctxOtherPerson = { personId: 'partner', caller: 'mcp:hermes', card: { id: 'card-a', level: 'L12' as const, path: [] } }

    // Even if an agent passes a bogus wing in args, it is ignored/stripped and derived from ctx.
    const saveA = await control.call('memory_remember', { content: 'Launch SaaS MVP on Friday', room: 'decisions', wing: 'ashutosh:card-b' }, ctxCardA)
    expect(saveA.status).toBe('done')
    expect((saveA as { status: 'done'; result: { wing: string } }).result.wing).toBe('ashutosh:card-a')

    const recallA = await control.call('memory_recall', { query: 'Launch MVP', room: 'decisions' }, ctxCardA)
    expect(recallA.status).toBe('done')
    expect((recallA as { status: 'done'; result: { entries: Array<{ content: string }> } }).result.entries).toHaveLength(1)

    const recallB = await control.call('memory_recall', { query: 'Launch MVP' }, ctxCardB)
    expect(recallB.status).toBe('done')
    expect((recallB as { status: 'done'; result: { entries: unknown[] } }).result.entries).toHaveLength(0)

    const recallOther = await control.call('memory_recall', { query: 'Launch MVP' }, ctxOtherPerson)
    expect(recallOther.status).toBe('done')
    expect((recallOther as { status: 'done'; result: { entries: unknown[] } }).result.entries).toHaveLength(0)

    const emptySave = await control.call('memory_remember', { content: '   ' }, ctxCardA)
    expect(emptySave.status).toBe('error')
  })
})
