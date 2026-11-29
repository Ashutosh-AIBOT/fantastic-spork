import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { WorkspaceStore } from '../../src/main/workspace/store'
import { workspaceTools } from '../../src/main/card-control/tools/workspace'
import { MAX_BODY, cleanItem, resolveBinding, shownOn } from '../../src/shared/workspace'
import { FRAME_CSP, frameDoc, mdToHtml } from '../../src/shared/workspace-frame'
import { TODAY_PAPER } from '../../src/shared/workspace-starters'
import { BINDINGS } from '../../src/shared/workspace'

const mk = () => new WorkspaceStore(mkdtempSync(join(tmpdir(), 'ws-')), () => 1_000)

describe('workspace items', () => {
  it('make, change only what is passed, pin, list without bodies, delete', () => {
    const s = mk()
    const a = s.save({ kind: 'newspaper', title: 'Morning paper', body: '<h1>Hi</h1>', pinTo: ['all'] }, 'hermes')
    expect(a).toMatchObject({ ok: true, created: true }); if (!a.ok) return
    expect(a.item).toMatchObject({ format: 'html', icon: '📰', createdBy: 'hermes', pinTo: ['all'] })
    const b = s.save({ id: a.item.id, title: 'Evening paper' }, 'openclaw')
    expect(b).toMatchObject({ ok: true, created: false }); if (!b.ok) return
    expect(b.item).toMatchObject({ title: 'Evening paper', body: '<h1>Hi</h1>', createdBy: 'hermes' }) // the maker stays
    expect(s.list()).toEqual([expect.objectContaining({ id: a.item.id, bytes: 11 })]); expect(JSON.stringify(s.list())).not.toContain('<h1>')
    expect(s.remove(a.item.id)).toBe(true); expect(s.list()).toEqual([]); expect(s.remove(a.item.id)).toBe(false)
  })
  it('refuses a bad kind, no title, a huge body, bad json, and a full workspace', () => {
    const s = mk()
    expect(s.save({ kind: 'x', title: 't' }, 'a')).toMatchObject({ ok: false })
    expect(s.save({ kind: 'note', title: ' ' }, 'a')).toMatchObject({ ok: false })
    expect(cleanItem({ kind: 'note', title: 't', body: 'x'.repeat(MAX_BODY + 1) }, null, 1, 'a')).toMatchObject({ ok: false })
    expect(s.save({ kind: 'data', title: 'd', body: '{nope' }, 'a')).toMatchObject({ ok: false, error: expect.stringMatching(/JSON/) })
    for (let i = 0; i < 100; i++) expect(s.save({ kind: 'note', title: `n${i}`, body: '' }, 'a')).toMatchObject({ ok: true })
    expect(s.save({ kind: 'note', title: 'one more' }, 'a')).toMatchObject({ ok: false, error: expect.stringMatching(/full/) })
  })
  it('an id can never be a path: it is cleaned, and reads/deletes of "../x" find nothing', () => {
    const s = mk(); const dir = (s as unknown as { dir: string }).dir
    const r = s.save({ id: '../../evil', kind: 'note', title: 'x' }, 'a')
    expect(r.ok && r.item.id).toBe('evil'); expect(readdirSync(dir)).toEqual(['evil.json'])
    writeFileSync(join(dir, 'keep.json'), '{}'); expect(s.get('../keep')).toBeNull(); expect(s.remove('../keep')).toBe(false)
  })
  it('shows in a card\'s sidebar only when pinned to all or to that card', () => {
    expect(shownOn({ pinTo: ['all'] }, 'c1')).toBe(true); expect(shownOn({ pinTo: ['c2'] }, 'c1')).toBe(false); expect(shownOn({ pinTo: [] }, 'c1')).toBe(false)
  })
})

describe('what a page can read and run', () => {
  it('reads only the named app values, stage numbers 1-5, nothing else', () => {
    const data = { 'goal.headline': 'Protect', 'goal.stage.2.pct': 50, 'goal.stage.9.pct': 1, 'secret.key': 'sk-1' }
    expect(resolveBinding('goal.headline', data)).toBe('Protect'); expect(resolveBinding('goal.stage.2.pct', data)).toBe(50)
    expect(resolveBinding('goal.stage.9.pct', data)).toBeNull(); expect(resolveBinding('secret.key', data)).toBeNull()
  })
  it('the frame has no network, no forms, no base, and Markdown cannot inject HTML or links', () => {
    expect(FRAME_CSP).toMatch(/default-src 'none'/); expect(FRAME_CSP).toMatch(/form-action 'none'/)
    const doc = frameDoc({ format: 'md', title: 'x', body: '# Hi <script>alert(1)</script> **b**\n- [a](http://evil)' })
    expect(doc).toContain('<h1>Hi &lt;script&gt;alert(1)&lt;/script&gt; <b>b</b></h1>'); expect(doc).not.toMatch(/<a href/)
    expect(mdToHtml('- a\n- b')).toBe('<ul>\n<li>a</li>\n<li>b</li>\n</ul>')
    expect(frameDoc({ format: 'html', title: 't', body: '<span data-bind="goal.headline"></span>' })).toContain('data-bind="goal.headline"')
  })
})

describe('workspace MCP tools', () => {
  const s = mk()
  const d = { workspace: { list: () => s.list(), get: (i: string) => s.get(i), save: (r: unknown, by: string) => s.save(r, by), remove: (i: string) => s.remove(i) } } as never
  const t = Object.fromEntries(workspaceTools(d).map((x) => [x.name, x])); const ctx = { personId: 'p', caller: 'mcp:claude-code' }
  it('create, pin, read, update, list; delete is approve-tier and the rest are not', async () => {
    const c = await t.workspace_create!.run({ kind: 'tool', title: 'Goal board', body: '<b data-bind="goal.overall"></b>' }, ctx) as { id: string; createdBy: string }
    expect(c.createdBy).toBe('claude-code')
    expect(await t.workspace_pin!.run({ id: c.id, pinTo: ['all'] }, ctx)).toEqual({ id: c.id, pinTo: ['all'] })
    expect((await t.workspace_read!.run({ id: c.id }, ctx) as { body: string }).body).toContain('data-bind')
    await t.workspace_update!.run({ id: c.id, title: 'Goal board 2' }, ctx)
    expect((await t.workspace_list!.run({}, ctx) as Array<{ title: string }>)[0]!.title).toBe('Goal board 2')
    await expect(t.workspace_read!.run({ id: 'nope' }, ctx)).rejects.toThrow(/No item/)
    expect(t.workspace_delete!.tier).toBe('approve'); expect(t.workspace_create!.tier).toBe('write'); expect(t.workspace_list!.tier).toBe('read')
    expect((await t.workspace_bindings!.run({}, ctx) as unknown[]).length).toBeGreaterThan(10)
    await t.workspace_delete!.run({ id: c.id }, ctx); expect(s.list()).toEqual([])
  })
})

describe('hostile items (B-14)', () => {
  it('the policy comes before anything the item says, and nothing in the title or the Markdown can add a tag', () => {
    const html = frameDoc({ format: 'html', title: 'x</title><script>steal()</script>', body: '<meta http-equiv="Content-Security-Policy" content="default-src *"><img src="http://evil.test/p.png"><form action="http://evil.test"></form>' })
    expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('http://evil.test')); expect(html).not.toContain('</title><script>steal()')
    expect(html.match(/<title>.*?<\/title>/)![0]).toContain('&lt;script&gt;')
    const md = mdToHtml('![x](http://evil.test/a.png)\n<img src=x onerror=alert(1)>\n[link](javascript:alert(1))\n**ok**')
    expect(md).not.toMatch(/<img|<a |<script|onerror="|href=/); expect(md).toContain('<b>ok</b>')
  })
  it('the policy forbids the network, storage, frames, forms and a new base address', () => {
    for (const d of ["default-src 'none'", "form-action 'none'", "base-uri 'none'"]) expect(FRAME_CSP).toContain(d)
    expect(FRAME_CSP).not.toMatch(/connect-src|frame-src|https?:|\*/)
    expect(frameDoc({ format: 'md', title: 't', body: 'x' })).not.toMatch(/localStorage|document\.cookie|XMLHttpRequest|fetch\(|WebSocket|top\.location/)
  })
})

describe('the Today newspaper starter (B-11)', () => {
  it('is a valid item, asks only for names the app answers, and runs under the same policy', () => {
    const r = cleanItem({ ...TODAY_PAPER, pinTo: ['all'] }, null, 1, 'owner'); expect(r.ok).toBe(true)
    const names = [...TODAY_PAPER.body.matchAll(/data-bind="([^"]+)"/g)].map((m) => m[1]!)
    expect(names.length).toBeGreaterThan(3)
    for (const n of names) expect(BINDINGS.some(([k]) => k === n.replace(/\.stage\.[1-5]\./, '.stage.N.'))).toBe(true)
    expect(frameDoc(TODAY_PAPER)).toContain(FRAME_CSP); expect(TODAY_PAPER.body).not.toMatch(/<script|http:|https:|<img|<form/)
  })
})
