import { describe, expect, it } from 'vitest'
import { buildCardControl } from '../../../src/main/card-control/build'
import type { ToolOutcome } from '../../../src/main/card-control/types'
import { fakeDeps } from './fakes'

const ASH = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes' }
const THIAGO = { personId: 'vp-person-thiago', caller: 'mcp:openclaw' }
const result = (o: ToolOutcome): unknown => { if (o.status !== 'done') throw new Error(`expected done, got ${JSON.stringify(o)}`); return o.result }
const setup = (): ReturnType<typeof fakeDeps> & { c: ReturnType<typeof buildCardControl> } => { const f = fakeDeps(); return { ...f, c: buildCardControl(f.deps, () => undefined) } }

describe('the card tool list', () => {
  it('has unique names, a schema and annotations for every tool', () => {
    const { c } = setup()
    const tools = c.list()
    expect(new Set(tools.map((t) => t.name)).size).toBe(tools.length)
    expect(tools.length).toBeGreaterThanOrEqual(40)
    for (const t of tools) { expect(t.inputSchema.type).toBe('object'); expect(t.description.length).toBeGreaterThan(10); expect(typeof t.annotations.readOnlyHint).toBe('boolean') }
  })
  it('keeps the old tool names so already-registered agents keep working', () => {
    const names = setup().c.list().map((t) => t.name)
    for (const old of ['get_project_card', 'update_profile_stage', 'log_card_checkin', 'add_card_target', 'add_card_try', 'get_card_chat_history', 'send_card_chat', 'get_laptop_health', 'get_laptop_storage', 'get_laptop_security', 'clean_laptop_cache']) expect(names).toContain(old)
  })
  it('puts exactly the deleting/promoting tools behind approval', () => {
    const gated = setup().c.list().filter((t) => t.annotations.destructiveHint).map((t) => t.name).sort()
    // request_key_access: an agent's first use of a key waits for the person (P16).
    expect(gated).toEqual([
      'computer_use_action', 'computer_use_vscode_task', 'delete_profile_project', 'discard_sandbox_item',
      'execute_cleanup', 'freelancer_coding_harness', 'freelancer_reply_channel',
      'promote_sandbox_item', 'purge_trash', 'request_key_access', 'scraper_control_grant', 'sync_settings',
      'unprotect_item', 'workspace_delete'
    ])
  })
})

describe('profile tools', () => {
  it('reads the card and writes answers, stages and every kind of entry', async () => {
    const { c, data } = setup()
    expect(result(await c.call('get_project_card', {}, ASH))).toMatchObject({ brief: 'brief of vp-person-ashutosh' })
    await c.call('set_profile_value', { key: 'about.one-line-status', value: 'builder' }, ASH)
    await c.call('update_profile_stage', { stage: 2, target: 'Scale', done: true }, ASH)
    expect(data['vp-person-ashutosh'].values).toEqual({ 'about.one-line-status': 'builder', 'stage.2.target': 'Scale', 'stage.2.status': 'Done' }) // the keys the card itself reads
    await c.call('add_card_target', { title: 'Earn $5k/mo' }, ASH)
    await c.call('add_card_try', { title: 'Upwork', result: 'won one', success: true }, ASH)
    await c.call('log_card_checkin', { note: 'shipped MCP' }, ASH)
    const added = result(await c.call('add_card_entry', { kind: 'wish', data: { title: 'trip', nested: { no: 1 } } }, ASH)) as { id: string; data: object }
    expect(added.data).toEqual({ title: 'trip' })
    expect((result(await c.call('list_card_entries', { kind: 'try' }, ASH)) as unknown[]).length).toBe(1)
    expect(await c.call('update_profile_stage', { stage: 6 }, ASH)).toMatchObject({ status: 'error' })
  })
  it('edits and removes entries, returning the removed one', async () => {
    const { c } = setup()
    const e = result(await c.call('add_card_target', { title: 'A' }, ASH)) as { id: string }
    expect(result(await c.call('update_card_entry', { entryId: e.id, data: { title: 'B' } }, ASH))).toMatchObject({ data: { title: 'B' } })
    expect(result(await c.call('remove_card_entry', { entryId: e.id }, ASH))).toMatchObject({ removed: { id: e.id } })
    expect(await c.call('remove_card_entry', { entryId: e.id }, ASH)).toEqual({ status: 'error', error: 'No such entry.' })
  })
  it('keeps chat turns apart from check-ins and signs them with the agent', async () => {
    const { c } = setup()
    await c.call('log_card_checkin', { note: 'daily' }, ASH)
    await c.call('send_card_chat', { message: 'hello' }, ASH)
    const chat = result(await c.call('get_card_chat_history', {}, ASH)) as Array<{ data: Record<string, unknown> }>
    expect(chat).toHaveLength(1)
    expect(chat[0].data).toMatchObject({ note: '[Chat: hermes] hello', sender: 'hermes', channel: 'agent-chat' })
  })
  it('scopes data to the calling person', async () => {
    const { c, data } = setup()
    await c.call('log_card_checkin', { note: 'mine' }, THIAGO)
    expect(data['vp-person-ashutosh']).toBeUndefined()
    expect(data['vp-person-thiago'].entries).toHaveLength(1)
  })
})

describe('project card tools', () => {
  it('lists only the person’s own project cards (never smart_ai or other people’s)', async () => {
    const { c } = setup()
    const ids = (result(await c.call('list_profile_projects', {}, ASH)) as Array<{ id: string }>).map((p) => p.id)
    expect(ids).toEqual(['vp-ashutosh-card-freelance-1', 'legacy-card', 'vp-ashutosh-card-sys'])
    expect((result(await c.call('list_profile_projects', {}, THIAGO)) as Array<{ id: string }>).map((p) => p.id)).toEqual(['vp-thiago-card-content-1'])
  })
  it('reads one card with its logs, and never exposes vault keys', async () => {
    const { c, projects } = setup()
    projects[0].manualTokenKey = 'vault-key-1'
    const p = result(await c.call('get_profile_project', { projectId: 'vp-ashutosh-card-freelance-1' }, ASH)) as Record<string, unknown>
    expect(p.recentLogs).toHaveLength(1)
    expect(JSON.stringify(p)).not.toContain('vault-key-1')
    expect(await c.call('get_profile_project', { projectId: 'vp-thiago-card-content-1' }, ASH)).toEqual({ status: 'error', error: 'No such project card on this profile.' })
  })
  it('changes only the safe fields, refuses system cards, and can reopen a removed card', async () => {
    const { c, deps } = setup()
    expect(result(await c.call('update_profile_project', { projectId: 'vp-ashutosh-card-freelance-1', name: 'Acme v2', workflowStatus: 'removed', muted: true }, ASH))).toMatchObject({ name: 'Acme v2', workflowStatus: 'removed', muted: true })
    expect(result(await c.call('update_profile_project', { projectId: 'vp-ashutosh-card-freelance-1', workflowStatus: 'active' }, ASH))).toMatchObject({ workflowStatus: 'active' })
    expect(await c.call('update_profile_project', { projectId: 'vp-ashutosh-card-sys', name: 'x' }, ASH)).toMatchObject({ status: 'error', error: 'System cards cannot be changed.' })
    expect(await c.call('update_profile_project', { projectId: 'vp-ashutosh-card-freelance-1' }, ASH)).toMatchObject({ error: 'Nothing to change.' })
    expect(await c.call('update_profile_project', { projectId: 'vp-thiago-card-content-1', name: 'mine now' }, ASH)).toMatchObject({ status: 'error' })
    expect(deps.projects.upsert).toHaveBeenCalledTimes(2)
  })
  it('deletes a project card only after approval', async () => {
    const { c, deps } = setup()
    const q = await c.call('delete_profile_project', { projectId: 'legacy-card' }, ASH)
    expect(q.status).toBe('queued')
    expect(deps.projects.remove).not.toHaveBeenCalled()
    if (q.status !== 'queued') return
    expect(await c.decide(q.approvalId, true)).toMatchObject({ outcome: { ok: true, result: { deleted: 'legacy-card' } } })
    expect(deps.projects.remove).toHaveBeenCalledWith('legacy-card')
  })
})

describe('log tools', () => {
  it('reads the logs of the person’s cards, one card, or the whole app (owner only)', async () => {
    const { c } = setup()
    const msgs = (o: ToolOutcome): string[] => (result(o) as Array<{ message: string }>).map((e) => e.message)
    expect(msgs(await c.call('read_logs', {}, ASH))).toEqual(['acme synced'])
    expect(msgs(await c.call('read_logs', {}, THIAGO))).toEqual(['thiago synced'])
    expect(msgs(await c.call('read_logs', { projectId: 'vp-ashutosh-card-freelance-1' }, ASH))).toEqual(['acme synced'])
    expect(msgs(await c.call('read_logs', { scope: 'laptop' }, ASH))).toEqual(['app started'])
    expect(await c.call('read_logs', { scope: 'laptop' }, THIAGO)).toMatchObject({ status: 'error' })
    expect(await c.call('read_logs', { projectId: 'vp-thiago-card-content-1' }, ASH)).toMatchObject({ status: 'error' })
  })
})

describe('laptop, security and workshop tools', () => {
  it('reads live laptop data and cleans only known caches', async () => {
    const { c, deps } = setup()
    expect(result(await c.call('get_laptop_health', {}, ASH))).toEqual({ cpu: 5 })
    expect(result(await c.call('get_laptop_storage', { force: true }, ASH))).toEqual({ force: true })
    expect(await c.call('clean_laptop_cache', { targets: ['npm-cache', '/home'] }, ASH)).toMatchObject({ status: 'error' })
    expect(deps.laptop.cleanCaches).not.toHaveBeenCalled()
    expect(result(await c.call('clean_laptop_cache', { targets: ['npm-cache'] }, ASH))).toEqual({ cleaned: ['npm-cache'] })
  })
  it('runs scans and known diagnostics only, and sandboxes only GitHub URLs', async () => {
    const { c, deps } = setup()
    expect(result(await c.call('run_malware_scan', { mode: 'mini' }, ASH))).toEqual({ mode: 'mini' })
    expect(await c.call('run_malware_scan', { mode: 'nuke' }, ASH)).toMatchObject({ status: 'error' })
    expect(await c.call('run_security_agent_tool', { tool: 'rm_rf' }, ASH)).toMatchObject({ status: 'error' })
    expect(result(await c.call('run_security_agent_tool', { tool: 'inspect_network_socket' }, ASH))).toEqual({ t: 'inspect_network_socket' })
    expect(await c.call('sandbox_test_repo', { repoUrl: 'file:///etc' }, ASH)).toMatchObject({ status: 'error' })
    expect(await c.call('sandbox_test_repo', { repoUrl: 'https://github.com/a/b;rm' }, ASH)).toMatchObject({ status: 'error' })
    expect(result(await c.call('sandbox_test_repo', { repoUrl: 'https://github.com/owner/repo' }, ASH))).toEqual({ repoUrl: 'https://github.com/owner/repo' })
    expect(deps.security.sandboxRun).toHaveBeenCalledTimes(1)
  })
  it('gates sandbox promotion and cleanup deletes behind approval', async () => {
    const { c, deps } = setup()
    expect((await c.call('promote_sandbox_item', { id: 's1' }, ASH)).status).toBe('queued')
    expect((await c.call('execute_cleanup', { repoPaths: ['/home/x/repo'] }, ASH)).status).toBe('queued')
    expect(deps.security.sandboxPromote).not.toHaveBeenCalled()
    expect(deps.workshop.cleanupExecute).not.toHaveBeenCalled()
    const pending = result(await c.call('list_approvals', {}, ASH)) as { pending: Array<{ tool: string }> }
    expect(pending.pending.map((p) => p.tool)).toEqual(['promote_sandbox_item', 'execute_cleanup'])
    expect((result(await c.call('list_approvals', {}, THIAGO)) as { pending: unknown[] }).pending).toEqual([])
  })
  it('sets sync mode and syncs repos', async () => {
    const { c } = setup()
    expect(result(await c.call('set_workshop_repo_mode', { repoName: 'paperclip', mode: 'yami-fork' }, ASH))).toEqual({ n: 'paperclip', m: 'yami-fork' })
    expect(result(await c.call('sync_workshop_repo', { repoName: 'paperclip' }, ASH))).toEqual({ n: 'paperclip' })
  })
})

describe('protection tools', () => {
  it('protects at once when the person says "never delete", and checks deletability', async () => {
    const { c, deps } = setup()
    expect(result(await c.call('protect_item', { path: '/home/u/Desktop/thesis', reason: 'never delete' }, ASH))).toEqual({ path: '/home/u/Desktop/thesis', reason: 'never delete' })
    expect(result(await c.call('check_deletable', { path: '/home/u/Desktop/thesis/ch1.md' }, ASH))).toEqual({ path: '/home/u/Desktop/thesis/ch1.md', deletable: false, why: 'it is protected' })
    expect(result(await c.call('check_deletable', { path: '/home/u/Desktop/other' }, ASH))).toMatchObject({ deletable: true })
    expect(deps.protection.add).toHaveBeenCalledTimes(1)
  })
  it('unprotecting and purging wait for approval; restoring runs at once', async () => {
    const { c, deps } = setup()
    expect((await c.call('unprotect_item', { path: '/home/u/Desktop/thesis' }, ASH)).status).toBe('queued')
    expect((await c.call('purge_trash', {}, ASH)).status).toBe('queued')
    expect(deps.protection.remove).not.toHaveBeenCalled()
    expect(deps.protection.purge).not.toHaveBeenCalled()
    expect(result(await c.call('restore_from_trash', { id: 't1' }, ASH))).toEqual({ restored: 't1' })
  })
})

describe('activity tools', () => {
  it('lists and reads only the person’s own cards (and the shared level cards for the laptop owner)', async () => {
    const { c } = setup()
    expect((result(await c.call('list_card_activity', {}, ASH)) as Array<{ cardId: string }>).map((x) => x.cardId)).toEqual(['vp-ashutosh-card-freelance-1', 'L1:the-void'])
    expect((result(await c.call('list_card_activity', {}, THIAGO)) as Array<{ cardId: string }>).map((x) => x.cardId)).toEqual(['vp-thiago-card-content-1'])
    expect(result(await c.call('read_card_activity', { cardId: 'vp-ashutosh-card-freelance-1', kinds: ['click', 'bogus'] }, ASH))).toEqual([{ t: 1, kind: 'click', cardId: 'vp-ashutosh-card-freelance-1', level: 'L12' }])
    expect(await c.call('read_card_activity', { cardId: 'vp-thiago-card-content-1' }, ASH)).toMatchObject({ status: 'error', error: 'No such card on this profile.' })
    expect(await c.call('read_card_activity', { cardId: 'L1:the-void' }, THIAGO)).toMatchObject({ status: 'error' })
    expect(await c.call('read_card_activity', { cardId: 'vp-ashutosh-card-freelance-1', day: '26-11-2026' }, ASH)).toMatchObject({ status: 'error' })
    expect(await c.call('read_activity_combined', { cardIds: ['vp-thiago-card-content-1'] }, ASH)).toMatchObject({ status: 'error', error: 'One or more requested cards are not on this profile.' })
  })
})

describe('the whole card through MCP: fields, stages, life goal (one agent can add everything)', () => {
  it('list_profile_fields shows every real key with its kind, options and current value; filters by page and empty', async () => {
    const { c } = setup()
    await c.call('set_profile_value', { key: 'about.city', value: 'Pune' }, ASH)
    const all = result(await c.call('list_profile_fields', {}, ASH)) as Array<{ key: string; kind: string; value: string; options?: string[] }>
    expect(all.length).toBeGreaterThan(150)
    expect(all.find((f) => f.key === 'about.city')).toMatchObject({ value: 'Pune', kind: 'text' })
    expect(all.find((f) => f.key === 'stage.1.status')).toMatchObject({ kind: 'select', options: ['Not started', 'On track', 'Behind', 'Done'] })
    expect(all.find((f) => f.key === 'goal.headline')).toBeTruthy()
    const money = result(await c.call('list_profile_fields', { page: 'money', onlyEmpty: true }, ASH)) as Array<{ page: string; value: string }>
    expect(money.length).toBeGreaterThan(3); expect(money.every((f) => f.page === 'money' && f.value === '')).toBe(true)
  })
  it('set_profile_fields saves the valid keys in one call and rejects the rest with the reason; previous values come back', async () => {
    const { c, data } = setup()
    await c.call('set_profile_value', { key: 'about.city', value: 'Pune' }, ASH)
    const r = result(await c.call('set_profile_fields', { fields: { 'about.city': 'Mumbai', 'money.savings': 120000, 'money.runway-months': 'many', 'stage.1.status': 'Winning', 'nope.field': 'x', 'about.country': { a: 1 } } }, ASH)) as { applied: Array<{ key: string; previous: string; value: string }>; rejected: Array<{ key: string; reason: string }> }
    expect(r.applied).toEqual([{ key: 'about.city', previous: 'Pune', value: 'Mumbai' }, { key: 'money.savings', previous: '', value: '120000' }])
    expect(r.rejected.map((x) => x.key).sort()).toEqual(['about.country', 'money.runway-months', 'nope.field', 'stage.1.status'])
    expect(r.rejected.find((x) => x.key === 'money.runway-months')!.reason).toContain('needs a number'); expect(r.rejected.find((x) => x.key === 'stage.1.status')!.reason).toContain('Options: Not started, On track, Behind, Done'); expect(r.rejected.find((x) => x.key === 'nope.field')!.reason).toContain('list_profile_fields')
    expect(data['vp-person-ashutosh'].values).toMatchObject({ 'about.city': 'Mumbai', 'money.savings': '120000' }); expect(data['vp-person-ashutosh'].values['nope.field']).toBeUndefined()
    expect(await c.call('set_profile_value', { key: 'made.up', value: 'x' }, ASH)).toMatchObject({ status: 'error' })
  })
  it('update_profile_stage writes the keys the card reads (target, unit, due, status) and returns the stage', async () => {
    const { c, data } = setup()
    expect(result(await c.call('update_profile_stage', { stage: 1, target: 'Runway', unit: 'USD/month', due: '2027-03', status: 'On track' }, ASH))).toEqual({ stage: 1, target: 'Runway', unit: 'USD/month', due: '2027-03', status: 'On track' })
    expect(data['vp-person-ashutosh'].values).toMatchObject({ 'stage.1.target': 'Runway', 'stage.1.unit': 'USD/month', 'stage.1.due': '2027-03', 'stage.1.status': 'On track' })
    await c.call('update_profile_stage', { stage: 1, done: true }, ASH); expect(data['vp-person-ashutosh'].values['stage.1.status']).toBe('Done')
    await c.call('update_profile_stage', { stage: 1, done: false }, ASH); expect(data['vp-person-ashutosh'].values['stage.1.status']).toBe('On track')
    expect(await c.call('update_profile_stage', { stage: 2, status: 'Winning' }, ASH)).toMatchObject({ status: 'error' })
  })
  it('set_life_goal changes the goal the card and every agent brief use; an empty headline goes back to the default', async () => {
    const { c, data } = setup()
    expect(result(await c.call('set_life_goal', { headline: 'Keep my family safe', lines: ['Money first', ' ', 'Then freedom'] }, ASH))).toEqual({ headline: 'Keep my family safe', lines: ['Money first', 'Then freedom'] })
    expect(data['vp-person-ashutosh'].values).toMatchObject({ 'goal.headline': 'Keep my family safe', 'goal.lines': 'Money first\nThen freedom' })
    const { goalFrom } = await import('../../../src/shared/profile-schema')
    expect(goalFrom(data['vp-person-ashutosh'].values, 'vp-person-ashutosh')).toEqual({ headline: 'Keep my family safe', lines: ['Money first', 'Then freedom'] })
    expect(await c.call('set_life_goal', {}, ASH)).toMatchObject({ status: 'error' })
    await c.call('set_life_goal', { reset: true }, ASH)
    expect(goalFrom(data['vp-person-ashutosh'].values, 'vp-person-ashutosh').headline).toContain('Protect my family')
  })
  it('the stage and goal the agent wrote appear in the brief that every agent reads', async () => {
    const { buildContext } = await import('../../../src/shared/person-context')
    const v = { 'goal.headline': 'Keep my family safe', 'stage.1.target': 'Runway', 'stage.1.unit': 'USD/month', 'stage.1.status': 'On track' }
    const text = buildContext('Ashutosh', {}, { values: v, entries: [] } as never, 14, 'vp-person-ashutosh')
    expect(text).toContain('Goal: Keep my family safe'); expect(text).toContain('Stage 1: Runway USD/month'); expect(text).toContain('(On track)')
  })
})

describe('create_profile_project (B-12)', () => {
  it('makes a card of a built type in the caller\'s own profile; it shows up in the list and stays the caller\'s', async () => {
    const { c } = setup()
    const made = result(await c.call('create_profile_project', { name: '  Upwork gigs ', cardType: 'auto_job_apply' }, ASH)) as { id: string; name: string; cardType: string; profileId: string }
    expect(made).toMatchObject({ name: 'Upwork gigs', cardType: 'auto_job_apply', profileId: 'p1' }); expect(made.id).toMatch(/^proj-/)
    expect((result(await c.call('list_profile_projects', {}, ASH)) as Array<{ id: string }>).map((p) => p.id)).toContain(made.id)
    expect((result(await c.call('list_profile_projects', {}, THIAGO)) as Array<{ id: string }>).map((p) => p.id)).not.toContain(made.id)
  })
  it('refuses an empty or long name, a type that is not built or is a system card, and a profile that is not the caller\'s', async () => {
    const { c } = setup()
    for (const a of [{ name: '   ' }, { name: 'x'.repeat(121) }, { name: 'ok', cardType: 'smart_ai' }, { name: 'ok', cardType: 'domain_scraper' }, { name: 'ok', cardType: 'nonsense' }, { name: 'ok', profileId: 'vp-thiago-p' }]) expect(await c.call('create_profile_project', a, ASH)).toMatchObject({ status: 'error' })
  })
  it('is a write (no approval): it adds, it never deletes', () => {
    const t = setup().c.list().find((x) => x.name === 'create_profile_project')!; expect(t.annotations.destructiveHint).toBeFalsy(); expect(t.annotations.readOnlyHint).toBe(false)
  })
})
