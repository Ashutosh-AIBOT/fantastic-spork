import { describe, expect, it, vi } from 'vitest'
import { ApprovalQueue } from '../../../src/main/card-control/approvals'
import { createCardControl, type AuditEntry } from '../../../src/main/card-control/registry'
import type { CardTool } from '../../../src/main/card-control/types'
import { validateArgs } from '../../../src/main/card-control/validate'

const ctx = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes' }
const tool = (name: string, tier: CardTool['tier'], run: CardTool['run'] = async (a) => a): CardTool => ({
  name, title: name, description: `${name} tool`, tier, run,
  input: { type: 'object', properties: { n: { type: 'integer', minimum: 1, maximum: 5 }, s: { type: 'string', enum: ['a', 'b'] } } }
})

describe('argument validation', () => {
  it('accepts good arguments and drops unknown keys', () => {
    expect(validateArgs({ type: 'object', properties: { n: { type: 'integer' } } }, { n: 2, extra: 'x' })).toEqual({ ok: true, args: { n: 2 } })
  })
  it('rejects wrong types, ranges, enums, missing required and non-objects', () => {
    const schema = { type: 'object' as const, properties: { n: { type: 'integer' as const, minimum: 1 }, s: { type: 'string' as const, enum: ['a'] }, l: { type: 'array' as const, items: { type: 'string' as const }, maxItems: 1 } }, required: ['n'] }
    expect(validateArgs(schema, {})).toMatchObject({ ok: false, error: 'missing required argument: n' })
    expect(validateArgs(schema, { n: 1.5 })).toMatchObject({ ok: false })
    expect(validateArgs(schema, { n: 0 })).toMatchObject({ ok: false })
    expect(validateArgs(schema, { n: 1, s: 'z' })).toMatchObject({ ok: false })
    expect(validateArgs(schema, { n: 1, l: ['a', 'b'] })).toMatchObject({ ok: false })
    expect(validateArgs(schema, { n: 1, l: [1] })).toMatchObject({ ok: false })
    expect(validateArgs(schema, [1])).toMatchObject({ ok: false, error: 'arguments must be an object' })
  })
})

describe('card control registry', () => {
  it('lists tools with MCP annotations that match their tier', () => {
    const c = createCardControl([tool('r', 'read'), tool('w', 'write'), tool('x', 'approve')], () => undefined)
    const byName = Object.fromEntries(c.list().map((t) => [t.name, t]))
    expect(byName.r.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false })
    expect(byName.w.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: false })
    expect(byName.x.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true })
    expect(byName.x.description).toContain('Needs the person’s approval')
  })

  it('refuses duplicate tool names', () => {
    expect(() => createCardControl([tool('a', 'read'), tool('a', 'write')], () => undefined)).toThrow('duplicate card tool: a')
  })

  it('runs read/write/act tools at once and audits them without argument values', async () => {
    const audit = vi.fn<(e: AuditEntry) => void>()
    const c = createCardControl([tool('w', 'write')], audit)
    expect(await c.call('w', { n: 3, s: 'b' }, ctx)).toEqual({ status: 'done', result: { n: 3, s: 'b' } })
    expect(audit).toHaveBeenCalledWith({ tool: 'w', tier: 'write', personId: ctx.personId, caller: 'mcp:hermes', status: 'done', argKeys: ['n', 's'] })
  })

  it('returns errors for unknown tools, bad arguments and failing tools', async () => {
    const c = createCardControl([tool('boom', 'act', async () => { throw new Error('disk on fire') })], () => undefined)
    expect(await c.call('nope', {}, ctx)).toEqual({ status: 'error', error: 'unknown tool: nope' })
    expect(await c.call('boom', { n: 9 }, ctx)).toMatchObject({ status: 'error' })
    expect(await c.call('boom', {}, ctx)).toEqual({ status: 'error', error: 'disk on fire' })
  })

  it('never lets a broken audit sink break a call', async () => {
    const c = createCardControl([tool('r', 'read')], () => { throw new Error('log full') })
    expect(await c.call('r', {}, ctx)).toMatchObject({ status: 'done' })
  })

  it('queues approve-tier tools, runs them only after approval, and records the outcome', async () => {
    const run = vi.fn(async () => ({ deleted: true }))
    const audit = vi.fn<(e: AuditEntry) => void>()
    const c = createCardControl([tool('del', 'approve', run)], audit)
    const out = await c.call('del', { n: 1 }, ctx)
    expect(out.status).toBe('queued')
    expect(run).not.toHaveBeenCalled()
    const id = out.status === 'queued' ? out.approvalId : ''
    expect(c.approvals().pending.map((p) => p.id)).toEqual([id])
    const done = await c.decide(id, true)
    expect(run).toHaveBeenCalledWith({ n: 1 }, ctx)
    expect(done).toMatchObject({ decision: 'approved', outcome: { ok: true, result: { deleted: true } } })
    expect(c.approvals()).toMatchObject({ pending: [], history: [{ id, decision: 'approved' }] })
    expect(audit.mock.calls.map((x) => x[0].status)).toEqual(['queued', 'approved'])
    await expect(c.decide(id, true)).rejects.toThrow('unknown or has expired')
  })

  it('does not run a rejected action, and records a failed approved one', async () => {
    const run = vi.fn(async () => { throw new Error('locked') })
    const c = createCardControl([tool('del', 'approve', run)], () => undefined)
    const a = await c.call('del', {}, ctx); const b = await c.call('del', {}, ctx)
    if (a.status !== 'queued' || b.status !== 'queued') throw new Error('expected queued')
    expect(await c.decide(a.approvalId, false)).toMatchObject({ decision: 'rejected' })
    expect(run).not.toHaveBeenCalled()
    expect(await c.decide(b.approvalId, true)).toMatchObject({ decision: 'approved', outcome: { ok: false, error: 'locked' } })
  })
})

describe('approval queue', () => {
  it('expires pending approvals after 24 hours', () => {
    let t = Date.parse('2026-11-26T00:00:00Z')
    const q = new ApprovalQueue(() => t, () => 'id1')
    q.propose('del', 'Delete', {}, ctx)
    t += 24 * 60 * 60 * 1000
    expect(q.take('id1')).toBeNull()
    expect(q.list().history[0]).toMatchObject({ id: 'id1', decision: 'expired' })
  })
  it('caps how many actions can wait', () => {
    let i = 0
    const q = new ApprovalQueue(Date.now, () => `id${i++}`)
    for (let k = 0; k < 50; k++) q.propose('del', 'Delete', {}, ctx)
    expect(() => q.propose('del', 'Delete', {}, ctx)).toThrow('too many actions')
  })
})
