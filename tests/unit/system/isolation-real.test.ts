import { describe, expect, it } from 'vitest'
import { buildSystemData } from '../../../src/main/system/system-tree'
import { BOARD_USERS } from '../../../src/shared/system'
import { buildBoardData, buildCompaniesData, buildLeadersData } from '../../../src/main/system/leaders-tree'
import { boardIds, COMPANIES_IDS, DOMAINS_LORD_IDS, LEADERS_IDS, seedSystemUsers } from '../../../src/main/system/seed'
import { inWorld, setSpace, setSystemUser, setWorld, systemUserOf, type SystemUser } from '../../../src/main/world'

const users = [{ user: 'domains-lord' as SystemUser, data: buildSystemData(), ids: DOMAINS_LORD_IDS }, { user: 'world-leaders' as SystemUser, data: buildLeadersData(), ids: LEADERS_IDS }, { user: 'world-companies' as SystemUser, data: buildCompaniesData(), ids: COMPANIES_IDS }, ...BOARD_USERS.map((b) => ({ user: b.id as SystemUser, data: buildBoardData(b), ids: boardIds(b.prefix) }))]

describe('the nine system users, from their real data', () => {
  it('every card belongs to exactly one user, ids never collide between users, and each card sits in a workspace of its own user', () => {
    const seen = new Map<string, SystemUser>()
    for (const u of users) {
      expect(u.data.tree.cards).toBeGreaterThan(8)
      for (const w of u.data.tree.workspaces) for (const c of w.cards) {
        expect(systemUserOf({ id: c.id }), c.id).toBe(u.user); expect(seen.has(c.id), `${c.id} in two users`).toBe(false); seen.set(c.id, u.user)
        expect(systemUserOf({ id: u.ids.company(w.group) }), c.id).toBe(u.user); expect(systemUserOf({ id: u.ids.profile(w.group, c.domain) }), c.id).toBe(u.user)
      }
    }
    expect(new Set(seen.values()).size).toBe(9)
  })
  it('a profile only has cards of its own workspace, and every workspace has an Observer of the same user', async () => {
    const stored = { companies: [] as Array<{ id: string }>, profiles: [] as Array<{ id: string; companyId: string; observer?: boolean }>, cards: [] as Array<{ id: string; companyId?: string; profileId?: string }> }
    await seedSystemUsers(users.map((u) => ({ data: u.data, ids: u.ids })), { companyStore: { ensureSystem: async (i) => { stored.companies = i } }, profileStore: { ensureSystem: async (i) => { stored.profiles = i } }, monitorStore: { ensureSystemProjects: async (i) => { stored.cards = i as never } } })
    const profile = new Map(stored.profiles.map((p) => [p.id, p])); const company = new Set(stored.companies.map((c) => c.id))
    for (const c of stored.cards) { const p = profile.get(c.profileId!); expect(p, c.id).toBeTruthy(); expect(p!.companyId, c.id).toBe(c.companyId); expect(company.has(c.companyId!), c.id).toBe(true) }
    for (const co of company) expect(stored.profiles.some((p) => p.observer && p.companyId === co), co).toBe(true)
    expect(new Set(stored.cards.map((c) => c.id)).size).toBe(stored.cards.length)
  })
  it('the chosen user shows its own items only in the Working Space; the User Company space and the other users show none of them', () => {
    const all = users.flatMap((u) => u.data.tree.workspaces.flatMap((w) => [{ id: u.ids.company(w.group) }, ...w.cards.map((c) => ({ id: c.id }))]))
    setWorld('system'); setSpace('workspace')
    for (const u of users) { setSystemUser(u.user); const shown = inWorld(all); expect(shown.length).toBeGreaterThan(0); expect(shown.every((i) => systemUserOf(i) === u.user)).toBe(true); setSpace('companies'); expect(inWorld(all)).toEqual([]); setSpace('workspace') }
    setSystemUser('domains-lord'); setWorld('earth')
  })
})

describe('no card is lost between the data files and the tree', () => {
  it('every (profile, section) of a board user with rows in the sources is a card (ids that cut to the same 40 letters would silently drop one)', async () => {
    const { readFileSync } = await import('node:fs'); const { join } = await import('node:path')
    const rows = (JSON.parse(readFileSync(join(process.cwd(), 'resources/website-scraper-sources.json'), 'utf8')) as { sites: Record<string, Array<{ id: string; section: string }>> }).sites
    for (const b of BOARD_USERS) {
      const want = new Set<string>()
      for (const [id, list] of Object.entries(rows)) if (id.startsWith(`${b.prefix}-`)) for (const r of list) want.add(`${/-(\d+)-\d+$/.exec(r.id)?.[1]}|${r.section}`)
      expect(buildBoardData(b).tree.cards, b.id).toBe(want.size)
    }
  })
})
