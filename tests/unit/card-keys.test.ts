import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { KeyStore, type KeyCipher } from '../../src/main/keys/store'
import { buildCardControl } from '../../src/main/card-control/build'
import { allowedKeyUrl } from '../../src/main/card-control/tools/keys'
import type { KeyGrant } from '../../src/shared/card-keys'
import { maskSecrets } from '../../src/shared/secrets'
import { fakeDeps } from './card-control/fakes'

const SECRET = 'sk-test-SUPERSECRET-value-123456'
const cipher: KeyCipher = { encrypt: (p) => Buffer.from([...p].reverse().join('')).toString('base64'), decrypt: (c) => [...Buffer.from(c, 'base64').toString()].reverse().join('') }
const seg = (level: string, id: string) => ({ level: level as never, id, name: id.split(':')[1] })
const EARTH = [seg('L1', 'L1:the-void'), seg('L2', 'L2:v1'), seg('L3', 'L3:mw'), seg('L4', 'L4:o'), seg('L5', 'L5:sol'), seg('L6', 'L6:earth')]
const INDIA = [...EARTH, seg('L7', 'L7:india')]
const MARS = [...EARTH.slice(0, 5), seg('L6', 'L6:mars')]
const g = (path: typeof EARTH, includeChildren: boolean, agents: KeyGrant['agents'] = ['any']): KeyGrant => ({ cardId: path.at(-1)!.id, cardPath: path, includeChildren, agents })

describe('P16 key store', () => {
  let dir: string; let file: string; let store: KeyStore
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'keys-')); file = join(dir, 'card-keys.json'); store = new KeyStore(file, cipher) })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('the value is never in what the page gets, nor in the file; only the last 4 characters', () => {
    const v = store.add({ label: 'OpenAI', service: 'api.openai.com', value: SECRET, grant: g(EARTH, true) })
    expect(JSON.stringify(v)).not.toContain(SECRET)
    expect(v.fingerprint).toBe('…3456')
    expect(readFileSync(file, 'utf8')).not.toContain(SECRET)
    expect(JSON.stringify(store.listFor(EARTH))).not.toContain(SECRET)
  })

  it('refuses to save without secure storage: nothing is written', () => {
    const plain = new KeyStore(file, { encrypt: () => { throw new Error('no secure key storage') }, decrypt: (c) => c })
    expect(() => plain.add({ label: 'x', service: '', value: SECRET, grant: g(EARTH, false) })).toThrow(/secure key storage/)
    expect(existsSync(file)).toBe(false)
  })

  it('a grant with "cards inside it" reaches children (marked inherited); never siblings or parents', () => {
    store.add({ label: 'Shared', service: '', value: SECRET, grant: g(EARTH, true) })
    store.add({ label: 'Earth only', service: '', value: 'another-secret-value', grant: g(EARTH, false) })
    expect(store.listFor(EARTH).map((k) => [k.label, k.inheritedFrom])).toEqual([['Shared', null], ['Earth only', null]])
    expect(store.listFor(INDIA).map((k) => [k.label, k.inheritedFrom])).toEqual([['Shared', 'earth']])
    expect(store.listFor(MARS)).toEqual([])
    expect(store.listFor(EARTH.slice(0, 5))).toEqual([])
  })

  it('an agent needs approval the first time; after that it is only recorded; revoke stops it at once', () => {
    const k = store.add({ label: 'K', service: '', value: SECRET, grant: g(EARTH, true, ['openclaw']) })
    expect(() => store.useFor(k.id, INDIA, 'hermes')).toThrow(/agent_not_allowed/)
    expect(() => store.useFor(k.id, INDIA, 'openclaw')).toThrow(/needs_approval/)
    store.approveAgent(k.id, 'openclaw')
    expect(store.useFor(k.id, INDIA, 'openclaw').value).toBe(SECRET)
    expect(store.listFor(EARTH)[0]).toMatchObject({ lastUsedBy: 'openclaw' })
    expect(() => store.useFor(k.id, MARS, 'openclaw')).toThrow(/out_of_scope/)
    store.revoke(k.id, 'L6:earth')
    expect(() => store.useFor(k.id, INDIA, 'openclaw')).toThrow(/out_of_scope/)
  })

  it('a saved value is masked wherever it shows up (logs, exports, uploads)', () => {
    store.add({ label: 'Odd shape', service: '', value: 'plainword-k3y-9x', grant: g(EARTH, false) })
    expect(maskSecrets('calling with plainword-k3y-9x now')).toBe('calling with [REDACTED_KEY] now')
  })
})

describe('P16 agent tools', () => {
  let dir: string
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'keytools-')) })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  function setup() {
    const store = new KeyStore(join(dir, 'k.json'), cipher)
    const k = store.add({ label: 'API', service: 'example.com', value: SECRET, grant: g(EARTH, true) })
    const sent: Array<{ url: string; headers: Record<string, string> }> = []
    const f = fakeDeps()
    f.deps.keys = {
      listFor: (p) => store.listFor(p), approveAgent: (id, a) => store.approveAgent(id, a), useFor: (id, p, a) => store.useFor(id, p, a),
      fetch: (async (url: string, init: { headers: Record<string, string> }) => { sent.push({ url, headers: init.headers }); return new Response(`echo ${init.headers.Authorization}`, { status: 200 }) }) as unknown as typeof fetch
    }
    const c = buildCardControl(f.deps, () => undefined)
    const ctx = { personId: 'vp-person-ashutosh', caller: 'mcp:openclaw', card: { id: 'L7:india', level: 'L7' as const, path: INDIA } }
    return { c, ctx, k, sent, store }
  }

  it('first use is queued for the person; once approved, use_key sends the key in a header and never returns it', async () => {
    const { c, ctx, k, sent } = setup()
    expect(await c.call('use_key', { keyId: k.id, purpose: 'test', url: 'https://api.example.com/v1/me' }, ctx)).toMatchObject({ status: 'error', error: expect.stringContaining('needs_approval') })
    const q = await c.call('request_key_access', { keyId: k.id, purpose: 'read my profile' }, ctx) as { status: string; approvalId: string }
    expect(q.status).toBe('queued')
    expect(c.approvals().pending[0]!.args.cardId).toBe('L7:india')
    await c.decide(q.approvalId, true)
    const r = await c.call('use_key', { keyId: k.id, purpose: 'test', url: 'https://api.example.com/v1/me' }, ctx) as { status: string; result: { status: number; body: string } }
    expect(sent[0]!.headers.Authorization).toBe(`Bearer ${SECRET}`)
    expect(r.result.status).toBe(200)
    expect(JSON.stringify(r)).not.toContain(SECRET)
  })

  it('reveal only for an agent the person allowed; local/private/plain-http targets are refused', async () => {
    const { c, ctx, k, store } = setup()
    store.approveAgent(k.id, 'openclaw')
    expect(await c.call('use_key', { keyId: k.id, purpose: 'x', reveal: true }, ctx)).toMatchObject({ status: 'error', error: expect.stringContaining('reveal_not_allowed') })
    store.setReveal(k.id, 'openclaw', true)
    expect(await c.call('use_key', { keyId: k.id, purpose: 'x', reveal: true }, ctx)).toMatchObject({ status: 'done', result: { value: SECRET } })
    for (const bad of ['http://api.example.com', 'https://127.0.0.1:47321/api', 'https://localhost/x', 'https://192.168.1.4/', 'https://user:pw@example.com/']) expect(() => allowedKeyUrl(bad), bad).toThrow()
    expect(allowedKeyUrl('https://api.openai.com/v1/models').hostname).toBe('api.openai.com')
  })
})
